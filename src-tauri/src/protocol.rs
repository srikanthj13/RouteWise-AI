use serde::{Deserialize, Serialize};
use std::fmt;
use std::io::{self, BufRead};
use zeroize::Zeroize;

pub const PROTOCOL_VERSION: u32 = 1;
pub const MAX_CONTROL_FRAME_BYTES: usize = 64 * 1024;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ProtocolError {
    FrameTooLarge,
    InvalidUtf8,
    MalformedJson,
    UnsupportedVersion(u32),
    MissingRequestId,
    MissingType,
    InvalidReadyPort,
    UnexpectedEof,
    Io(String),
}

impl fmt::Display for ProtocolError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::FrameTooLarge => write!(f, "Control frame exceeds 64 KiB limit"),
            Self::InvalidUtf8 => write!(f, "Control frame is not valid UTF-8"),
            Self::MalformedJson => write!(f, "Control frame is malformed JSON"),
            Self::UnsupportedVersion(v) => {
                write!(f, "Unsupported control protocol version: {v} (expected {PROTOCOL_VERSION})")
            }
            Self::MissingRequestId => write!(f, "Control frame requires a non-empty req_id"),
            Self::MissingType => write!(f, "Control frame requires a non-empty type"),
            Self::InvalidReadyPort => write!(f, "ready frame reported an invalid localhost port"),
            Self::UnexpectedEof => write!(f, "Sidecar stdout closed before protocol response"),
            Self::Io(msg) => write!(f, "Control-pipe I/O failure: {msg}"),
        }
    }
}

/// Outbound versioned control-pipe command frames.
/// Reserved vault commands (`unlock_vault`, `lock_vault`, `rekey_vault`) intentionally live
/// in the enum schema so later phases can enable them without changing framing.
#[derive(Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ControlCommand {
    Init {
        v: u32,
        req_id: String,
        sidecar_token: String,
        app_data_dir: String,
        logs_dir: String,
    },
    Shutdown {
        v: u32,
        req_id: String,
    },
    #[allow(dead_code)]
    UnlockVault {
        v: u32,
        req_id: String,
        profile_id: String,
    },
    #[allow(dead_code)]
    LockVault {
        v: u32,
        req_id: String,
        profile_id: String,
    },
    #[allow(dead_code)]
    RekeyVault {
        v: u32,
        req_id: String,
        profile_id: String,
    },
}

impl ControlCommand {
    pub fn init(
        req_id: impl Into<String>,
        sidecar_token: impl Into<String>,
        app_data_dir: impl Into<String>,
        logs_dir: impl Into<String>,
    ) -> Self {
        Self::Init {
            v: PROTOCOL_VERSION,
            req_id: req_id.into(),
            sidecar_token: sidecar_token.into(),
            app_data_dir: app_data_dir.into(),
            logs_dir: logs_dir.into(),
        }
    }

    pub fn shutdown(req_id: impl Into<String>) -> Self {
        Self::Shutdown {
            v: PROTOCOL_VERSION,
            req_id: req_id.into(),
        }
    }
}

impl fmt::Debug for ControlCommand {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Init {
                v,
                req_id,
                sidecar_token: _,
                app_data_dir,
                logs_dir,
            } => f
                .debug_struct("Init")
                .field("v", v)
                .field("req_id", req_id)
                .field("sidecar_token", &"[REDACTED]")
                .field("app_data_dir", app_data_dir)
                .field("logs_dir", logs_dir)
                .finish(),
            Self::Shutdown { v, req_id } => f
                .debug_struct("Shutdown")
                .field("v", v)
                .field("req_id", req_id)
                .finish(),
            Self::UnlockVault {
                v,
                req_id,
                profile_id,
            } => f
                .debug_struct("UnlockVault")
                .field("v", v)
                .field("req_id", req_id)
                .field("profile_id", profile_id)
                .finish(),
            Self::LockVault {
                v,
                req_id,
                profile_id,
            } => f
                .debug_struct("LockVault")
                .field("v", v)
                .field("req_id", req_id)
                .field("profile_id", profile_id)
                .finish(),
            Self::RekeyVault {
                v,
                req_id,
                profile_id,
            } => f
                .debug_struct("RekeyVault")
                .field("v", v)
                .field("req_id", req_id)
                .field("profile_id", profile_id)
                .finish(),
        }
    }
}

#[derive(Debug, Clone, Deserialize, PartialEq, Eq)]
pub struct InboundFrame {
    pub v: u32,
    #[serde(default)]
    pub req_id: Option<String>,
    #[serde(rename = "type")]
    pub msg_type: String,
    #[serde(default)]
    pub port: Option<u16>,
    #[serde(default)]
    pub pid: Option<u32>,
    #[serde(default)]
    pub op: Option<String>,
    #[serde(default)]
    pub code: Option<String>,
    #[serde(default)]
    pub message: Option<String>,
}

/// Serializes an outbound NDJSON control frame, enforcing the 64 KiB cap.
pub fn encode_command_frame(cmd: &ControlCommand) -> Result<Vec<u8>, ProtocolError> {
    let mut encoded = serde_json::to_vec(cmd).map_err(|_| ProtocolError::MalformedJson)?;
    encoded.push(b'\n');
    if encoded.len() > MAX_CONTROL_FRAME_BYTES {
        encoded.zeroize();
        return Err(ProtocolError::FrameTooLarge);
    }
    Ok(encoded)
}

/// Reads a single newline-delimited frame safely with bounded allocation.
pub fn read_bounded_line<R: BufRead>(
    reader: &mut R,
    max_bytes: usize,
) -> Result<Option<Vec<u8>>, ProtocolError> {
    let mut line = Vec::new();
    let mut oversized = false;

    loop {
        let available = match reader.fill_buf() {
            Ok(buf) => buf,
            Err(e) if e.kind() == io::ErrorKind::Interrupted => continue,
            Err(e) => return Err(ProtocolError::Io(e.to_string())),
        };

        if available.is_empty() {
            if oversized {
                return Err(ProtocolError::FrameTooLarge);
            }
            if line.is_empty() {
                return Ok(None);
            }
            return Ok(Some(line));
        }

        if let Some(newline_pos) = available.iter().position(|&b| b == b'\n') {
            if !oversized {
                if line.len() + newline_pos > max_bytes {
                    oversized = true;
                } else {
                    line.extend_from_slice(&available[..newline_pos]);
                }
            }
            reader.consume(newline_pos + 1);
            if oversized {
                return Err(ProtocolError::FrameTooLarge);
            }
            return Ok(Some(line));
        }

        if !oversized {
            if line.len() + available.len() > max_bytes {
                oversized = true;
                line.clear();
            } else {
                line.extend_from_slice(available);
            }
        }
        let consumed = available.len();
        reader.consume(consumed);
    }
}

/// Parses and validates a raw NDJSON line from the sidecar stdout stream.
pub fn parse_response_frame(raw_line: &[u8]) -> Result<InboundFrame, ProtocolError> {
    if raw_line.len() > MAX_CONTROL_FRAME_BYTES {
        return Err(ProtocolError::FrameTooLarge);
    }

    let trimmed_bytes = match raw_line.last() {
        Some(b'\r') => &raw_line[..raw_line.len() - 1],
        _ => raw_line,
    };

    let text = std::str::from_utf8(trimmed_bytes).map_err(|_| ProtocolError::InvalidUtf8)?;
    if text.trim().is_empty() {
        return Err(ProtocolError::MalformedJson);
    }

    let frame: InboundFrame =
        serde_json::from_str(text).map_err(|_| ProtocolError::MalformedJson)?;

    if frame.v != PROTOCOL_VERSION {
        return Err(ProtocolError::UnsupportedVersion(frame.v));
    }

    let msg_type = frame.msg_type.trim();
    if msg_type.is_empty() {
        return Err(ProtocolError::MissingType);
    }

    if let Some(req_id) = &frame.req_id {
        if req_id.trim().is_empty() {
            return Err(ProtocolError::MissingRequestId);
        }
    }

    if msg_type == "ready" && matches!(frame.port, None | Some(0)) {
        return Err(ProtocolError::InvalidReadyPort);
    }

    Ok(frame)
}

#[cfg(test)]
mod tests {
    use std::io::Cursor;

    use super::{
        encode_command_frame, parse_response_frame, read_bounded_line, ControlCommand,
        ProtocolError, MAX_CONTROL_FRAME_BYTES, PROTOCOL_VERSION,
    };

    #[test]
    fn redacts_secret_token_in_debug_formatting() {
        let cmd = ControlCommand::init("init-1", "super_secret_token_1234567890abcdef", "/tmp/d", "/tmp/l");
        let debug_str = format!("{cmd:?}");
        assert!(!debug_str.contains("super_secret_token"));
        assert!(debug_str.contains("[REDACTED]"));
    }

    #[test]
    fn enforces_64kib_limit_on_outbound_and_inbound_frames() {
        let big = "a".repeat(MAX_CONTROL_FRAME_BYTES);
        let cmd = ControlCommand::init("init-big", big, "/tmp/d", "/tmp/l");
        assert_eq!(encode_command_frame(&cmd), Err(ProtocolError::FrameTooLarge));

        let big_line = vec![b'x'; MAX_CONTROL_FRAME_BYTES + 10];
        let mut with_nl = big_line.clone();
        with_nl.push(b'\n');
        let mut cursor = Cursor::new(with_nl);
        assert_eq!(
            read_bounded_line(&mut cursor, MAX_CONTROL_FRAME_BYTES),
            Err(ProtocolError::FrameTooLarge)
        );
        assert_eq!(
            parse_response_frame(&big_line),
            Err(ProtocolError::FrameTooLarge)
        );
    }

    #[test]
    fn validates_version_and_ready_port() {
        let valid = br#"{"v":1,"req_id":"init-1","type":"ready","port":54321,"pid":999}"#;
        let parsed = parse_response_frame(valid).expect("valid ready frame");
        assert_eq!(parsed.v, PROTOCOL_VERSION);
        assert_eq!(parsed.port, Some(54321));

        let bad_ver = br#"{"v":2,"req_id":"init-1","type":"ready","port":54321}"#;
        assert_eq!(
            parse_response_frame(bad_ver),
            Err(ProtocolError::UnsupportedVersion(2))
        );

        let zero_port = br#"{"v":1,"req_id":"init-1","type":"ready","port":0}"#;
        assert_eq!(
            parse_response_frame(zero_port),
            Err(ProtocolError::InvalidReadyPort)
        );
    }

    #[test]
    fn rejects_malformed_json_and_empty_request_ids() {
        assert_eq!(
            parse_response_frame(br#"not json"#),
            Err(ProtocolError::MalformedJson)
        );
        assert_eq!(
            parse_response_frame(br#"{"v":1,"req_id":"   ","type":"ack"}"#),
            Err(ProtocolError::MissingRequestId)
        );
    }
}
