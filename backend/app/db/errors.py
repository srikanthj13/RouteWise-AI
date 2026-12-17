"""Explicit storage error definitions for desktop runtime boundaries."""


class DesktopStorageNotConfiguredError(RuntimeError):
    """
    Raised when persistent storage is accessed in desktop mode before
    encrypted profile vault storage is initialized.
    """
