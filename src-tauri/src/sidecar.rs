use std::fs::{self, OpenOptions};
use std::io::{BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex as StdMutex};
use std::thread;
use std::time::{Duration, Instant};

use serde::Serialize;
use tauri::{AppHandle, Manager};
use tokio::sync::{mpsc, Mutex as AsyncMutex};
use zeroize::Zeroizing;

use crate::paths::DesktopAppPaths;
use crate::protocol::{
    encode_command_frame, parse_response_frame, read_bounded_line, ControlCommand, InboundFrame,
    ProtocolError, MAX_CONTROL_FRAME_BYTES, PROTOCOL_VERSION,
};

const DEFAULT_STARTUP_TIMEOUT: Duration = Duration::from_secs(15);
const DEFAULT_SHUTDOWN_TIMEOUT: Duration = Duration::from_secs(3);
const HEALTH_POLL_INTERVAL: Duration = Duration::from_millis(50);

static REQUEST_COUNTER: AtomicU64 = AtomicU64::new(1);

fn next_req_id(prefix: &str) -> String {
    let n = REQUEST_COUNTER.fetch_add(1, Ordering::Relaxed);
    format!("{prefix}-{n}")
}

pub fn next_command_id(prefix: &str) -> String {
    next_req_id(prefix)
}

fn generate_sidecar_token() -> Result<Zeroizing<String>, String> {
    let mut raw = [0u8; 32];
    getrandom::fill(&mut raw).map_err(|e| format!("CSPRNG token generation failed: {e}"))?;
    let mut hex = String::with_capacity(raw.len() * 2);
    for byte in raw {
        use std::fmt::Write;
        let _ = write!(&mut hex, "{byte:02x}");
    }
    Ok(Zeroizing::new(hex))
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum BackendStateKind {
    Stopped,
    Starting,
    Ready,
    Error,
}

#[derive(Debug, Clone, Serialize)]
pub struct PublicBackendStatus {
    pub status: BackendStateKind,
    pub message: Option<String>,
    pub storage_ready: bool,
    pub trains_loaded: bool,
}

#[derive(Debug, Clone)]
pub struct SidecarLaunchConfig {
    pub program: PathBuf,
    pub args: Vec<String>,
    pub current_dir: Option<PathBuf>,
    pub extra_env: Vec<(String, String)>,
    pub app_data_dir: PathBuf,
    pub logs_dir: PathBuf,
    pub profiles_dir: PathBuf,
    pub startup_timeout: Duration,
    pub shutdown_timeout: Duration,
}

struct ActiveSidecar {
    child: Child,
    stdin: Arc<StdMutex<Option<ChildStdin>>>,
    port: u16,
    #[allow(dead_code)]
    pid: u32,
    token: Zeroizing<String>,
    shutdown_timeout: Duration,
    frame_rx: Arc<AsyncMutex<mpsc::Receiver<Result<InboundFrame, ProtocolError>>>>,
}

struct SidecarInner {
    status: PublicBackendStatus,
    process: Option<ActiveSidecar>,
}

/// Manages a single Python FastAPI sidecar child process, persistent control pipe,
/// dynamic loopback port, private token custody, readiness verification, and shutdown.
#[derive(Clone)]
pub struct SidecarManager {
    lifecycle_lock: Arc<AsyncMutex<()>>,
    command_lock: Arc<AsyncMutex<()>>,
    state: Arc<StdMutex<SidecarInner>>,
}

impl Default for SidecarManager {
    fn default() -> Self {
        Self::new()
    }
}

impl SidecarManager {
    pub fn new() -> Self {
        Self {
            lifecycle_lock: Arc::new(AsyncMutex::new(())),
            command_lock: Arc::new(AsyncMutex::new(())),
            state: Arc::new(StdMutex::new(SidecarInner {
                status: PublicBackendStatus {
                    status: BackendStateKind::Stopped,
                    message: None,
                    storage_ready: false,
                    trains_loaded: false,
                },
                process: None,
            })),
        }
    }

    pub fn public_status(&self) -> PublicBackendStatus {
        let mut guard = self.state.lock().expect("sidecar mutex poisoned");
        Self::reconcile_child_exit_locked(&mut guard);
        guard.status.clone()
    }

    pub fn authorized_endpoint(&self) -> Result<(u16, Zeroizing<String>), String> {
        let mut guard = self.state.lock().expect("sidecar mutex poisoned");
        Self::reconcile_child_exit_locked(&mut guard);

        let Some(proc) = guard.process.as_ref() else {
            return Err("Backend sidecar is not running".to_string());
        };
        if guard.status.status != BackendStateKind::Ready || proc.port == 0 {
            return Err("Backend sidecar is not ready yet".to_string());
        }
        Ok((proc.port, proc.token.clone()))
    }

    fn reconcile_child_exit_locked(guard: &mut SidecarInner) {
        if let Some(proc) = guard.process.as_mut() {
            if let Ok(Some(exit_status)) = proc.child.try_wait() {
                guard.process = None;
                if guard.status.status != BackendStateKind::Stopped {
                    guard.status = PublicBackendStatus {
                        status: BackendStateKind::Error,
                        message: Some(format!("Sidecar process exited unexpectedly ({exit_status})")),
                        storage_ready: false,
                        trains_loaded: false,
                    };
                }
            }
        }
    }

    pub async fn start(&self, config: SidecarLaunchConfig) -> Result<PublicBackendStatus, String> {
        let _lifecycle_guard = self.lifecycle_lock.lock().await;

        {
            let mut guard = self.state.lock().expect("sidecar mutex poisoned");
            Self::reconcile_child_exit_locked(&mut guard);
            if guard.status.status == BackendStateKind::Ready && guard.process.is_some() {
                return Ok(guard.status.clone());
            }
            guard.status = PublicBackendStatus {
                status: BackendStateKind::Starting,
                message: None,
                storage_ready: false,
                trains_loaded: false,
            };
        }

        let token = match generate_sidecar_token() {
            Ok(t) => t,
            Err(err) => {
                self.set_error_status(&err);
                return Err(err);
            }
        };

        fs::create_dir_all(&config.app_data_dir)
            .map_err(|e| format!("Failed creating app_data_dir: {e}"))?;
        fs::create_dir_all(&config.logs_dir)
            .map_err(|e| format!("Failed creating logs_dir: {e}"))?;
        fs::create_dir_all(&config.profiles_dir)
            .map_err(|e| format!("Failed creating profiles_dir: {e}"))?;

        let mut cmd = Command::new(&config.program);
        cmd.args(&config.args)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .env("ROUTEWISE_DESKTOP_MODE", "1")
            .env("ROUTEWISE_STORAGE_BACKEND", "desktop");

        if config.extra_env.is_empty() {
            cmd.env_remove("PYTHONPATH");
            cmd.env_remove("PYTHONHOME");
        }

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            if let Ok(meta) = fs::metadata(&config.program) {
                let mode = meta.permissions().mode();
                if mode & 0o111 == 0 {
                    let _ = fs::set_permissions(&config.program, fs::Permissions::from_mode(mode | 0o755));
                }
            }
        }

        if let Some(cwd) = &config.current_dir {
            cmd.current_dir(cwd);
        }
        for (k, v) in &config.extra_env {
            cmd.env(k, v);
        }

        #[cfg(windows)]
        {
            use std::os::windows::process::CommandExt;
            const CREATE_NO_WINDOW: u32 = 0x0800_0000;
            cmd.creation_flags(CREATE_NO_WINDOW);
        }

        let mut child = match cmd.spawn() {
            Ok(c) => c,
            Err(err) => {
                let msg = format!(
                    "Failed to launch Python sidecar '{}': {err}",
                    config.program.display()
                );
                self.set_error_status(&msg);
                return Err(msg);
            }
        };

        let mut stdin = child
            .stdin
            .take()
            .ok_or_else(|| "Failed to attach sidecar stdin pipe".to_string())?;
        let stdout = child
            .stdout
            .take()
            .ok_or_else(|| "Failed to attach sidecar stdout pipe".to_string())?;
        let stderr = child
            .stderr
            .take()
            .ok_or_else(|| "Failed to attach sidecar stderr pipe".to_string())?;

        spawn_redacted_stderr_drain(stderr, config.logs_dir.join("sidecar-stderr.log"), token.clone());
        let mut frame_rx = spawn_protocol_stdout_reader(stdout);

        let init_req_id = next_req_id("init");
        let init_cmd = ControlCommand::init(
            init_req_id.clone(),
            token.as_str(),
            config.app_data_dir.to_string_lossy().to_string(),
            config.logs_dir.to_string_lossy().to_string(),
            config.profiles_dir.to_string_lossy().to_string(),
        );
        let init_bytes = match encode_command_frame(&init_cmd) {
            Ok(bytes) => Zeroizing::new(bytes),
            Err(err) => {
                let msg = format!("Failed encoding init frame: {err}");
                cleanup_failed_child(&mut child, Some(stdin));
                self.set_error_status(&msg);
                return Err(msg);
            }
        };

        if let Err(err) = stdin.write_all(&init_bytes).and_then(|_| stdin.flush()) {
            let msg = format!("Failed sending init frame to sidecar: {err}");
            cleanup_failed_child(&mut child, Some(stdin));
            self.set_error_status(&msg);
            return Err(msg);
        }
        drop(init_bytes);

        let deadline = Instant::now() + config.startup_timeout;
        let ready_frame = match wait_for_ready_frame(&mut frame_rx, &mut child, &init_req_id, deadline).await
        {
            Ok(frame) => frame,
            Err(err) => {
                cleanup_failed_child(&mut child, Some(stdin));
                self.set_error_status(&err);
                return Err(err);
            }
        };

        let port = ready_frame.port.unwrap_or(0);
        let pid = ready_frame.pid.unwrap_or_else(|| child.id());

        let health_payload =
            match poll_sidecar_health(port, token.as_str(), &mut child, deadline).await {
                Ok(info) => info,
                Err(err) => {
                    cleanup_failed_child(&mut child, Some(stdin));
                    self.set_error_status(&err);
                    return Err(err);
                }
            };

        let trains_loaded = health_payload
            .get("trains_loaded")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);
        let storage_ready = health_payload
            .get("storage_ready")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);

        let ready_status = PublicBackendStatus {
            status: BackendStateKind::Ready,
            message: None,
            storage_ready,
            trains_loaded,
        };

        {
            let mut guard = self.state.lock().expect("sidecar mutex poisoned");
            guard.status = ready_status.clone();
            guard.process = Some(ActiveSidecar {
                child,
                stdin: Arc::new(StdMutex::new(Some(stdin))),
                port,
                pid,
                token,
                shutdown_timeout: config.shutdown_timeout,
                frame_rx: Arc::new(AsyncMutex::new(frame_rx)),
            });
        }

        Ok(ready_status)
    }

    /// Sends a serialized v1 control command over the persistent `stdin` pipe and waits
    /// for its matching `ack` / `err` reply on `stdout`, keeping sensitive bytes zeroized.
    pub async fn send_command(&self, cmd: ControlCommand) -> Result<InboundFrame, String> {
        let _cmd_guard = self.command_lock.lock().await;
        let expected_req_id = cmd.req_id().to_string();

        let (stdin_arc, rx_arc) = {
            let mut guard = self.state.lock().expect("sidecar mutex poisoned");
            Self::reconcile_child_exit_locked(&mut guard);
            let Some(proc) = guard.process.as_ref() else {
                return Err("Backend sidecar is not running".to_string());
            };
            if guard.status.status != BackendStateKind::Ready {
                return Err("Backend sidecar is not ready".to_string());
            }
            (Arc::clone(&proc.stdin), Arc::clone(&proc.frame_rx))
        };

        let encoded = Zeroizing::new(
            encode_command_frame(&cmd).map_err(|e| format!("Failed encoding command frame: {e}"))?,
        );

        {
            let mut stdin_guard = stdin_arc.lock().expect("stdin mutex poisoned");
            let Some(stdin) = stdin_guard.as_mut() else {
                return Err("Sidecar stdin pipe is closed".to_string());
            };
            stdin
                .write_all(&encoded)
                .and_then(|_| stdin.flush())
                .map_err(|e| format!("Failed writing command to sidecar stdin: {e}"))?;
        }
        drop(encoded);

        let mut rx_guard = rx_arc.lock().await;
        let deadline = Instant::now() + Duration::from_secs(10);

        loop {
            let now = Instant::now();
            if now >= deadline {
                return Err("Timed out waiting for sidecar control acknowledgement".to_string());
            }
            let remaining = deadline.saturating_duration_since(now);

            let item = match tokio::time::timeout(remaining, rx_guard.recv()).await {
                Ok(Some(res)) => res,
                Ok(None) => return Err("Sidecar stdout closed during control command".to_string()),
                Err(_) => return Err("Timed out waiting for sidecar control acknowledgement".to_string()),
            };

            let frame = item.map_err(|e| format!("Invalid sidecar response frame: {e}"))?;
            if frame.v != PROTOCOL_VERSION {
                return Err(format!("Unsupported sidecar protocol version {}", frame.v));
            }
            if frame.req_id.as_deref() != Some(expected_req_id.as_str()) {
                continue;
            }

            return match frame.msg_type.as_str() {
                "ack" => {
                    if frame.op.as_deref() == Some("unlock_vault") {
                        let mut guard = self.state.lock().expect("sidecar mutex poisoned");
                        guard.status.storage_ready = true;
                    } else if matches!(
                        frame.op.as_deref(),
                        Some("lock_vault") | Some("delete_vault")
                    ) {
                        let mut guard = self.state.lock().expect("sidecar mutex poisoned");
                        guard.status.storage_ready = false;
                    }
                    Ok(frame)
                }
                "err" | "fatal" => {
                    let code = frame.code.unwrap_or_else(|| "ERR_COMMAND_FAILED".to_string());
                    let msg = frame
                        .message
                        .unwrap_or_else(|| "Sidecar rejected control command".to_string());
                    Err(format!("{code}: {msg}"))
                }
                other => Err(format!("Unexpected control response type '{other}'")),
            };
        }
    }

    pub fn shutdown_blocking(&self, timeout_override: Option<Duration>) {
        let maybe_active = {
            let mut guard = self.state.lock().expect("sidecar mutex poisoned");
            guard.status = PublicBackendStatus {
                status: BackendStateKind::Stopped,
                message: None,
                storage_ready: false,
                trains_loaded: false,
            };
            guard.process.take()
        };

        let Some(mut active) = maybe_active else {
            return;
        };

        let effective_timeout = timeout_override.unwrap_or(active.shutdown_timeout);
        let req_id = next_req_id("shutdown");
        let maybe_stdin = active.stdin.lock().expect("stdin mutex poisoned").take();
        if let Some(mut stdin) = maybe_stdin {
            if let Ok(bytes) = encode_command_frame(&ControlCommand::shutdown(req_id.clone())) {
                let _ = stdin.write_all(&bytes);
                let _ = stdin.flush();
            }

            let wait_deadline = Instant::now() + effective_timeout;
            let mut ack_seen = false;
            while Instant::now() < wait_deadline {
                if !ack_seen {
                    if let Ok(mut rx_guard) = active.frame_rx.try_lock() {
                        while let Ok(item) = rx_guard.try_recv() {
                            if let Ok(frame) = item {
                                if frame.msg_type == "ack"
                                    && frame.op.as_deref() == Some("shutdown")
                                    && frame.req_id.as_deref() == Some(req_id.as_str())
                                {
                                    ack_seen = true;
                                }
                            }
                        }
                    }
                }
                match active.child.try_wait() {
                    Ok(Some(_)) => return,
                    Ok(None) => thread::sleep(Duration::from_millis(20)),
                    Err(_) => break,
                }
            }
        }

        let _ = active.child.kill();
        let _ = active.child.wait();
    }

    pub async fn shutdown(&self) {
        let _lifecycle_guard = self.lifecycle_lock.lock().await;
        self.shutdown_blocking(None);
    }

    fn set_error_status(&self, msg: &str) {
        let mut guard = self.state.lock().expect("sidecar mutex poisoned");
        guard.process = None;
        guard.status = PublicBackendStatus {
            status: BackendStateKind::Error,
            message: Some(msg.to_string()),
            storage_ready: false,
            trains_loaded: false,
        };
    }
}

impl Drop for SidecarManager {
    fn drop(&mut self) {
        // Only terminate the child process when the final manager clone is dropped.
        if Arc::strong_count(&self.state) == 1 {
            self.shutdown_blocking(Some(Duration::from_millis(500)));
        }
    }
}

fn spawn_redacted_stderr_drain(
    stderr: impl std::io::Read + Send + 'static,
    log_path: PathBuf,
    token: Zeroizing<String>,
) {
    thread::spawn(move || {
        let mut reader = BufReader::new(stderr);
        let mut log_file = OpenOptions::new().create(true).append(true).open(&log_path).ok();
        let mut line = String::new();

        loop {
            line.clear();
            match std::io::BufRead::read_line(&mut reader, &mut line) {
                Ok(0) => break,
                Ok(_) => {
                    let sanitized = line.replace(token.as_str(), "[REDACTED]");
                    #[cfg(debug_assertions)]
                    eprint!("[sidecar stderr] {sanitized}");
                    if let Some(file) = log_file.as_mut() {
                        let _ = file.write_all(sanitized.as_bytes());
                        let _ = file.flush();
                    }
                }
                Err(_) => break,
            }
        }
    });
}

fn spawn_protocol_stdout_reader(
    stdout: impl std::io::Read + Send + 'static,
) -> mpsc::Receiver<Result<InboundFrame, ProtocolError>> {
    let (tx, rx) = mpsc::channel(32);
    thread::spawn(move || {
        let mut reader = BufReader::new(stdout);
        loop {
            match read_bounded_line(&mut reader, MAX_CONTROL_FRAME_BYTES) {
                Ok(None) => {
                    let _ = tx.blocking_send(Err(ProtocolError::UnexpectedEof));
                    break;
                }
                Ok(Some(raw)) => {
                    let parsed = parse_response_frame(&raw);
                    if tx.blocking_send(parsed).is_err() {
                        break;
                    }
                }
                Err(err) => {
                    let _ = tx.blocking_send(Err(err));
                    break;
                }
            }
        }
    });
    rx
}

async fn wait_for_ready_frame(
    frame_rx: &mut mpsc::Receiver<Result<InboundFrame, ProtocolError>>,
    child: &mut Child,
    expected_req_id: &str,
    deadline: Instant,
) -> Result<InboundFrame, String> {
    loop {
        if let Ok(Some(exit_status)) = child.try_wait() {
            return Err(format!("Sidecar exited before becoming ready ({exit_status})"));
        }

        let now = Instant::now();
        if now >= deadline {
            return Err("Timed out waiting for sidecar ready acknowledgement".to_string());
        }
        let remaining = deadline.saturating_duration_since(now);

        let item = match tokio::time::timeout(remaining, frame_rx.recv()).await {
            Ok(Some(res)) => res,
            Ok(None) => return Err("Sidecar stdout closed unexpectedly before ready".to_string()),
            Err(_) => return Err("Timed out waiting for sidecar ready acknowledgement".to_string()),
        };

        let frame = item.map_err(|e| format!("Invalid sidecar protocol frame: {e}"))?;
        if frame.v != PROTOCOL_VERSION {
            return Err(format!("Unsupported sidecar protocol version {}", frame.v));
        }

        match frame.msg_type.as_str() {
            "ready" => {
                if frame.req_id.as_deref() != Some(expected_req_id) {
                    return Err("Sidecar ready frame returned mismatched req_id".to_string());
                }
                return Ok(frame);
            }
            "fatal" | "err" => {
                let code = frame.code.unwrap_or_else(|| "ERR_INIT_FAILED".to_string());
                let msg = frame
                    .message
                    .unwrap_or_else(|| "Sidecar failed to initialize".to_string());
                return Err(format!("{code}: {msg}"));
            }
            other => {
                return Err(format!(
                    "Unexpected protocol message '{other}' received prior to ready"
                ));
            }
        }
    }
}

async fn poll_sidecar_health(
    port: u16,
    token: &str,
    child: &mut Child,
    deadline: Instant,
) -> Result<serde_json::Value, String> {
    let client = reqwest::Client::builder()
        .no_proxy()
        .timeout(Duration::from_secs(2))
        .build()
        .map_err(|e| format!("Failed creating health check client: {e}"))?;
    let health_url = format!("http://127.0.0.1:{port}/health");

    loop {
        if let Ok(Some(exit_status)) = child.try_wait() {
            return Err(format!(
                "Sidecar terminated during health check ({exit_status})"
            ));
        }

        if let Ok(resp) = client
            .get(&health_url)
            .header("X-RouteWise-Sidecar-Token", token)
            .send()
            .await
        {
            if resp.status().is_success() {
                if let Ok(body) = resp.json::<serde_json::Value>().await {
                    if body.get("status").and_then(|v| v.as_str()) == Some("ok") {
                        return Ok(body);
                    }
                }
            }
        }

        if Instant::now() >= deadline {
            return Err("Timed out verifying sidecar HTTP /health readiness".to_string());
        }
        tokio::time::sleep(HEALTH_POLL_INTERVAL).await;
    }
}

fn cleanup_failed_child(child: &mut Child, stdin: Option<ChildStdin>) {
    drop(stdin);
    let _ = child.kill();
    let _ = child.wait();
}

/// Resolves the sidecar binary (release bundle) or dev Python module.
pub fn resolve_launch_config(
    app: &AppHandle,
    paths: &DesktopAppPaths,
) -> Result<SidecarLaunchConfig, String> {
    #[cfg(debug_assertions)]
    if let Some(bin_override) = std::env::var_os("ROUTEWISE_SIDECAR_BIN") {
        let bin_path = PathBuf::from(bin_override);
        return Ok(SidecarLaunchConfig {
            program: bin_path,
            args: Vec::new(),
            current_dir: None,
            extra_env: Vec::new(),
            app_data_dir: paths.local_data_dir.clone(),
            logs_dir: paths.logs_dir.clone(),
            profiles_dir: paths.profiles_dir.clone(),
            startup_timeout: DEFAULT_STARTUP_TIMEOUT,
            shutdown_timeout: DEFAULT_SHUTDOWN_TIMEOUT,
        });
    }

    let binary_name = if cfg!(windows) {
        "routewise-backend.exe"
    } else {
        "routewise-backend"
    };

    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Ok(resource_dir) = app.path().resource_dir() {
        candidates.push(
            resource_dir
                .join("sidecar")
                .join("routewise-backend")
                .join(binary_name),
        );
        candidates.push(
            resource_dir
                .join("resources")
                .join("sidecar")
                .join("routewise-backend")
                .join(binary_name),
        );
        candidates.push(resource_dir.join("routewise-backend").join(binary_name));
    }
    if let Ok(exe_path) = std::env::current_exe() {
        if let Some(exe_dir) = exe_path.parent() {
            candidates.push(
                exe_dir
                    .join("sidecar")
                    .join("routewise-backend")
                    .join(binary_name),
            );
            candidates.push(
                exe_dir
                    .join("resources")
                    .join("sidecar")
                    .join("routewise-backend")
                    .join(binary_name),
            );
        }
    }

    for bundled in candidates {
        if bundled.is_file() {
            return Ok(SidecarLaunchConfig {
                program: bundled,
                args: Vec::new(),
                current_dir: None,
                extra_env: Vec::new(),
                app_data_dir: paths.local_data_dir.clone(),
                logs_dir: paths.logs_dir.clone(),
                profiles_dir: paths.profiles_dir.clone(),
                startup_timeout: DEFAULT_STARTUP_TIMEOUT,
                shutdown_timeout: DEFAULT_SHUTDOWN_TIMEOUT,
            });
        }
    }

    if cfg!(debug_assertions) {
        let backend_dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .map(|root| root.join("backend"))
            .ok_or_else(|| "Unable to resolve repository backend directory".to_string())?;

        let venv_python = if cfg!(windows) {
            backend_dir.join(".venv").join("Scripts").join("python.exe")
        } else {
            backend_dir.join(".venv").join("bin").join("python3")
        };

        let python_bin = if let Some(explicit_py) = std::env::var_os("ROUTEWISE_PYTHON_BIN") {
            PathBuf::from(explicit_py)
        } else if venv_python.is_file() {
            venv_python
        } else {
            PathBuf::from("python3")
        };

        return Ok(SidecarLaunchConfig {
            program: python_bin,
            args: vec!["-m".to_string(), "app.main_desktop".to_string()],
            current_dir: Some(backend_dir.clone()),
            extra_env: vec![(
                "PYTHONPATH".to_string(),
                backend_dir.to_string_lossy().to_string(),
            )],
            app_data_dir: paths.local_data_dir.clone(),
            logs_dir: paths.logs_dir.clone(),
            profiles_dir: paths.profiles_dir.clone(),
            startup_timeout: DEFAULT_STARTUP_TIMEOUT,
            shutdown_timeout: DEFAULT_SHUTDOWN_TIMEOUT,
        });
    }

    Err("Bundled Python backend sidecar executable was not found in app resources".to_string())
}

#[cfg(test)]
mod tests {
    use std::path::PathBuf;
    use std::time::Duration;

    use super::{BackendStateKind, SidecarLaunchConfig, SidecarManager};

    fn test_temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "routewise_sidecar_rust_test_{name}_{}",
            std::process::id()
        ));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn inline_python_config(script: &str, base: &std::path::Path, timeout: Duration) -> SidecarLaunchConfig {
        let backend_dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("backend");
        let venv_python = if cfg!(windows) {
            backend_dir.join(".venv").join("Scripts").join("python.exe")
        } else {
            backend_dir.join(".venv").join("bin").join("python3")
        };
        let program = if venv_python.is_file() {
            venv_python
        } else if cfg!(windows) {
            PathBuf::from("python")
        } else {
            PathBuf::from("python3")
        };

        SidecarLaunchConfig {
            program,
            args: vec!["-c".to_string(), script.to_string()],
            current_dir: None,
            extra_env: Vec::new(),
            app_data_dir: base.join("data"),
            logs_dir: base.join("logs"),
            profiles_dir: base.join("profiles"),
            startup_timeout: timeout,
            shutdown_timeout: Duration::from_millis(500),
        }
    }

    #[test]
    fn handles_startup_timeout_and_cleans_up_child() {
        tauri::async_runtime::block_on(async {
            let base = test_temp_dir("timeout");
            let manager = SidecarManager::new();
            let cfg = inline_python_config(
                "import sys, time; sys.stdin.readline(); time.sleep(30)",
                &base,
                Duration::from_millis(250),
            );

            let result = manager.start(cfg).await;
            assert!(result.is_err());
            let status = manager.public_status();
            assert_eq!(status.status, BackendStateKind::Error);
            assert!(status.message.unwrap_or_default().contains("Timed out"));

            let _ = std::fs::remove_dir_all(&base);
        });
    }

    #[test]
    fn handles_early_child_exit_failure() {
        tauri::async_runtime::block_on(async {
            let base = test_temp_dir("early_exit");
            let manager = SidecarManager::new();
            let cfg = inline_python_config(
                "import sys; sys.exit(2)",
                &base,
                Duration::from_secs(2),
            );

            let result = manager.start(cfg).await;
            assert!(result.is_err());
            assert_eq!(manager.public_status().status, BackendStateKind::Error);

            let _ = std::fs::remove_dir_all(&base);
        });
    }

    #[test]
    fn rejects_invalid_protocol_version_on_ready() {
        tauri::async_runtime::block_on(async {
            let base = test_temp_dir("bad_version");
            let manager = SidecarManager::new();
            let cfg = inline_python_config(
                r#"import json, sys, time
line = json.loads(sys.stdin.readline())
sys.stdout.write(json.dumps({"v": 99, "req_id": line["req_id"], "type": "ready", "port": 55555}) + "\n")
sys.stdout.flush()
time.sleep(2)"#,
                &base,
                Duration::from_secs(2),
            );

            let result = manager.start(cfg).await;
            assert!(result.is_err());
            assert!(result.unwrap_err().contains("Unsupported control protocol version"));
            assert_eq!(manager.public_status().status, BackendStateKind::Error);

            let _ = std::fs::remove_dir_all(&base);
        });
    }

    #[test]
    fn rejects_oversized_frame_on_ready() {
        tauri::async_runtime::block_on(async {
            let base = test_temp_dir("oversized");
            let manager = SidecarManager::new();
            let cfg = inline_python_config(
                r#"import sys
sys.stdin.readline()
sys.stdout.write("{" + "\"pad\":\"" + ("a" * 70000) + "\"}\n")
sys.stdout.flush()"#,
                &base,
                Duration::from_secs(2),
            );

            let result = manager.start(cfg).await;
            assert!(result.is_err());
            assert!(result.unwrap_err().contains("64 KiB"));
            assert_eq!(manager.public_status().status, BackendStateKind::Error);

            let _ = std::fs::remove_dir_all(&base);
        });
    }

    #[test]
    fn starts_verifies_health_avoids_duplicate_and_shuts_down_cleanly() {
        tauri::async_runtime::block_on(async {
            let base = test_temp_dir("ready_shutdown");
            let manager = SidecarManager::new();
            let spawn_marker = base.join("spawns.log");
            let marker_escaped = spawn_marker.to_string_lossy().replace('\\', "\\\\");
            let script = format!(
                r#"
import http.server, json, os, sys, threading
with open("{marker_escaped}", "a") as fh:
    fh.write(str(os.getpid()) + "\n")
init = json.loads(sys.stdin.readline())
token = init["sidecar_token"]

class FastHTTPServer(http.server.ThreadingHTTPServer):
    def server_bind(self):
        http.server.socketserver.TCPServer.server_bind(self)
        self.server_name = "127.0.0.1"
        self.server_port = self.server_address[1]

class Handler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get("X-RouteWise-Sidecar-Token") != token:
            self.send_response(401)
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(b'{{"status":"ok","trains_loaded":true,"storage_ready":false}}')
    def log_message(self, *args):
        pass

srv = FastHTTPServer(("127.0.0.1", 0), Handler)
port = srv.server_address[1]
t = threading.Thread(target=srv.serve_forever, daemon=True)
t.start()
sys.stdout.write(json.dumps({{"v": 1, "req_id": init["req_id"], "type": "ready", "port": port, "pid": os.getpid()}}) + "\n")
sys.stdout.flush()
cmd = json.loads(sys.stdin.readline())
if cmd["type"] == "shutdown":
    sys.stdout.write(json.dumps({{"v": 1, "req_id": cmd["req_id"], "type": "ack", "op": "shutdown"}}) + "\n")
    sys.stdout.flush()
    srv.shutdown()
"#
            );
            let cfg = inline_python_config(&script, &base, Duration::from_secs(5));
            let status = manager.start(cfg.clone()).await.expect("mock sidecar should start cleanly");
            assert_eq!(status.status, BackendStateKind::Ready);
            assert!(status.trains_loaded);
            assert!(!status.storage_ready);

            // Calling start again while running must not spawn a duplicate process.
            let second = manager.start(cfg).await.expect("second start should reuse running sidecar");
            assert_eq!(second.status, BackendStateKind::Ready);
            let spawn_lines = std::fs::read_to_string(&spawn_marker).unwrap();
            assert_eq!(spawn_lines.lines().count(), 1);

            manager.shutdown().await;
            assert_eq!(manager.public_status().status, BackendStateKind::Stopped);
            assert!(manager.authorized_endpoint().is_err());

            let _ = std::fs::remove_dir_all(&base);
        });
    }

    #[test]
    fn integrates_with_real_fastapi_desktop_sidecar_and_proxy() {
        use crate::proxy::{forward_sidecar_request, SidecarHttpRequest};
        use serde_json::json;

        let backend_dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .parent()
            .unwrap()
            .join("backend");
        let venv_python = if cfg!(windows) {
            backend_dir.join(".venv").join("Scripts").join("python.exe")
        } else {
            backend_dir.join(".venv").join("bin").join("python3")
        };
        assert!(
            venv_python.is_file(),
            "backend/.venv Python interpreter is required at {}",
            venv_python.display()
        );

        tauri::async_runtime::block_on(async {
            let base = test_temp_dir("real_python");
            let manager = SidecarManager::new();
            let cfg = SidecarLaunchConfig {
                program: venv_python,
                args: vec!["-m".to_string(), "app.main_desktop".to_string()],
                current_dir: Some(backend_dir.clone()),
                extra_env: vec![(
                    "PYTHONPATH".to_string(),
                    backend_dir.to_string_lossy().to_string(),
                )],
                app_data_dir: base.join("data"),
                logs_dir: base.join("logs"),
                profiles_dir: base.join("profiles"),
                startup_timeout: Duration::from_secs(15),
                shutdown_timeout: Duration::from_secs(3),
            };

            let status = manager
                .start(cfg)
                .await
                .expect("real Python desktop sidecar should start and pass /health");
            assert_eq!(status.status, BackendStateKind::Ready);
            assert!(status.trains_loaded);
            assert!(!status.storage_ready);

            // Allowlisted recommendation call succeeds offline through Rust proxy
            let rec_resp = forward_sidecar_request(
                &manager,
                SidecarHttpRequest {
                    method: "POST".to_string(),
                    path: "/api/v1/recommendation".to_string(),
                    body: Some(json!({
                        "query": {
                            "source": "Kolkata",
                            "destination": "Bhubaneswar",
                            "journey_date": "2026-12-20",
                            "budget": 2000,
                            "preference": "balanced"
                        },
                        "options": [{
                            "id": "train-12821",
                            "mode": "train",
                            "provider": "Dhauli Express",
                            "source": "Kolkata",
                            "destination": "Bhubaneswar",
                            "departure_time": "2026-12-20T09:15:00",
                            "arrival_time": "2026-12-20T16:25:00",
                            "duration_minutes": 430,
                            "price": 550.0,
                            "currency": "INR",
                            "stops": 3,
                            "multimodal": false,
                            "segments": [],
                            "score": 91.5,
                            "tags": ["Balanced"],
                            "booking_source": "IRCTC",
                            "booking_url": "https://www.irctc.co.in/nget/train-search",
                            "data_quality": "estimated"
                        }]
                    })),
                },
            )
            .await
            .expect("proxy recommendation should succeed");
            assert_eq!(rec_resp.status, 200);
            assert_eq!(rec_resp.body["best_route"]["id"], "train-12821");

            // Unbacked route search must fail explicitly (503) rather than using in-memory storage
            let search_resp = forward_sidecar_request(
                &manager,
                SidecarHttpRequest {
                    method: "POST".to_string(),
                    path: "/api/v1/routes/search".to_string(),
                    body: Some(json!({
                        "source": "Kolkata",
                        "destination": "Bhubaneswar",
                        "journey_date": "2026-12-20",
                        "budget": 2000,
                        "preference": "balanced"
                    })),
                },
            )
            .await
            .expect("proxy should return HTTP 503 payload cleanly");
            assert_eq!(search_resp.status, 503);

            // Disallowed route is blocked by Rust proxy before HTTP call
            let blocked = forward_sidecar_request(
                &manager,
                SidecarHttpRequest {
                    method: "GET".to_string(),
                    path: "/api/v1/auth/me".to_string(),
                    body: None,
                },
            )
            .await;
            assert!(blocked.is_err());

            manager.shutdown().await;
            assert_eq!(manager.public_status().status, BackendStateKind::Stopped);
            let _ = std::fs::remove_dir_all(&base);
        });
    }

    #[test]
    fn integrates_with_staged_pyinstaller_sidecar_lifecycle_and_restart() {
        use crate::paths::DesktopAppPaths;
        use crate::proxy::{forward_sidecar_request, SidecarHttpRequest};
        use crate::vault::VaultManager;
        use zeroize::Zeroizing;

        let binary_name = if cfg!(windows) {
            "routewise-backend.exe"
        } else {
            "routewise-backend"
        };
        let staged_bin = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("resources")
            .join("sidecar")
            .join("routewise-backend")
            .join(binary_name);
        if !staged_bin.is_file() {
            panic!(
                "Staged PyInstaller sidecar missing at {}; run `npm --prefix frontend run stage:resources` first",
                staged_bin.display()
            );
        }

        tauri::async_runtime::block_on(async {
            let base = test_temp_dir("staged_pyinstaller");
            let paths = DesktopAppPaths::from_root(&base).unwrap();
            let manager = SidecarManager::new();
            let vault = VaultManager::new();

            let cfg = SidecarLaunchConfig {
                program: staged_bin,
                args: Vec::new(),
                current_dir: None,
                extra_env: Vec::new(),
                app_data_dir: paths.local_data_dir.clone(),
                logs_dir: paths.logs_dir.clone(),
                profiles_dir: paths.profiles_dir.clone(),
                startup_timeout: Duration::from_secs(20),
                shutdown_timeout: Duration::from_secs(3),
            };

            // 1. Start bundled sidecar, verify /health, create & unlock profile
            let st1 = manager.start(cfg.clone()).await.expect("staged sidecar starts");
            assert_eq!(st1.status, BackendStateKind::Ready);
            assert!(st1.trains_loaded);

            let health = forward_sidecar_request(
                &manager,
                SidecarHttpRequest {
                    method: "GET".to_string(),
                    path: "/health".to_string(),
                    body: None,
                },
            )
            .await
            .expect("health via proxy");
            assert_eq!(health.status, 200);
            assert_eq!(health.body["trains_loaded"], true);

            let created = vault
                .create_and_unlock_vault(
                    &manager,
                    &paths,
                    "Packaged User",
                    Zeroizing::new("PackagedPass!2026".to_string()),
                    Zeroizing::new("PackagedPass!2026".to_string()),
                )
                .await
                .expect("create and unlock inside staged sidecar");
            assert!(created.vault_status.unlocked);

            // 2. Clean shutdown + lock keys, then restart sidecar and re-unlock profile
            vault.clear_keys_sync();
            manager.shutdown().await;
            assert_eq!(manager.public_status().status, BackendStateKind::Stopped);

            let st2 = manager.start(cfg).await.expect("staged sidecar restarts cleanly");
            assert_eq!(st2.status, BackendStateKind::Ready);
            let unlocked = vault
                .unlock_vault(
                    &manager,
                    &paths,
                    &created.profile.id,
                    Zeroizing::new("PackagedPass!2026".to_string()),
                )
                .await
                .expect("unlock after sidecar restart");
            assert!(unlocked.unlocked);

            vault.lock_vault(&manager).await.unwrap();
            manager.shutdown().await;

            // Verify logs never leak password
            let log1 = std::fs::read_to_string(paths.logs_dir.join("sidecar.log")).unwrap_or_default();
            let log2 = std::fs::read_to_string(paths.logs_dir.join("sidecar-stderr.log")).unwrap_or_default();
            assert!(!log1.contains("PackagedPass!2026"));
            assert!(!log2.contains("PackagedPass!2026"));

            let _ = std::fs::remove_dir_all(&base);
        });
    }
}
