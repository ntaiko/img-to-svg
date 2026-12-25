use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use tauri::Manager;

#[cfg(windows)]
use std::os::windows::process::CommandExt;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

fn find_processor(app: &tauri::AppHandle) -> PathBuf {
    // 1. Check Tauri resource directory
    if let Ok(resource_dir) = app.path().resource_dir() {
        let candidates = [
            resource_dir.join("processor.py"),
            resource_dir.join("_up_").join("processor.py"),
            resource_dir.join("resources").join("processor.py"),
        ];
        for c in &candidates {
            if c.exists() {
                return c.clone();
            }
        }
    }

    // 2. Search parent directories of current_exe()
    if let Ok(exe_path) = std::env::current_exe() {
        let mut curr = exe_path.parent();
        while let Some(dir) = curr {
            let candidate = dir.join("processor.py");
            if candidate.exists() {
                return candidate;
            }
            curr = dir.parent();
        }
    }

    // 3. Search parent directories of current_dir()
    if let Ok(cwd) = std::env::current_dir() {
        let mut curr = Some(cwd.as_path());
        while let Some(dir) = curr {
            let candidate = dir.join("processor.py");
            if candidate.exists() {
                return candidate;
            }
            curr = dir.parent();
        }
    }

    PathBuf::from("processor.py")
}

fn find_python(processor_path: &Path) -> PathBuf {
    // 1. Check relative to processor_path
    if let Some(parent) = processor_path.parent() {
        let candidates = [
            parent.join(".venv").join("Scripts").join("python.exe"),
            parent.join(".venv").join("bin").join("python"),
            parent.join("venv").join("Scripts").join("python.exe"),
            parent.join("venv").join("bin").join("python"),
        ];
        for c in &candidates {
            if c.exists() {
                return c.clone();
            }
        }
    }

    // 2. Search parent directories of current_exe()
    if let Ok(exe_path) = std::env::current_exe() {
        let mut curr = exe_path.parent();
        while let Some(dir) = curr {
            let candidates = [
                dir.join(".venv").join("Scripts").join("python.exe"),
                dir.join(".venv").join("bin").join("python"),
                dir.join("venv").join("Scripts").join("python.exe"),
                dir.join("venv").join("bin").join("python"),
            ];
            for c in &candidates {
                if c.exists() {
                    return c.clone();
                }
            }
            curr = dir.parent();
        }
    }

    // 3. Search parent directories of current_dir()
    if let Ok(cwd) = std::env::current_dir() {
        let mut curr = Some(cwd.as_path());
        while let Some(dir) = curr {
            let candidates = [
                dir.join(".venv").join("Scripts").join("python.exe"),
                dir.join(".venv").join("bin").join("python"),
                dir.join("venv").join("Scripts").join("python.exe"),
                dir.join("venv").join("bin").join("python"),
            ];
            for c in &candidates {
                if c.exists() {
                    return c.clone();
                }
            }
            curr = dir.parent();
        }
    }

    // 4. Check VIRTUAL_ENV environment variable
    if let Ok(venv) = std::env::var("VIRTUAL_ENV") {
        let venv_path = PathBuf::from(venv);
        let win_py = venv_path.join("Scripts").join("python.exe");
        if win_py.exists() {
            return win_py;
        }
        let unix_py = venv_path.join("bin").join("python");
        if unix_py.exists() {
            return unix_py;
        }
    }

    // 5. Fallback to py or python in PATH
    #[cfg(windows)]
    {
        PathBuf::from("py")
    }
    #[cfg(not(windows))]
    {
        PathBuf::from("python3")
    }
}

#[tauri::command]
fn get_system_status(app: tauri::AppHandle) -> Result<serde_json::Value, String> {
    let processor = find_processor(&app);
    let python = find_python(&processor);
    let python_exists = python.exists();
    let processor_exists = processor.exists();

    Ok(serde_json::json!({
        "python_path": python.display().to_string(),
        "python_exists": python_exists,
        "processor_path": processor.display().to_string(),
        "processor_exists": processor_exists,
        "os": std::env::consts::OS,
        "arch": std::env::consts::ARCH,
    }))
}

#[tauri::command]
fn convert_image(app: tauri::AppHandle, payload: String) -> Result<String, String> {
    let processor = find_processor(&app);
    let python = find_python(&processor);

    let mut cmd = Command::new(&python);
    cmd.arg(&processor)
        .arg("--json")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());

    if let Some(parent) = processor.parent() {
        if parent.is_dir() {
            cmd.current_dir(parent);
        }
    }

    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Failed to spawn Python process ({:?}): {}", python, e))?;

    if let Some(mut stdin) = child.stdin.take() {
        stdin
            .write_all(payload.as_bytes())
            .map_err(|e| format!("Failed to write to Python stdin: {}", e))?;
    }

    let output = child
        .wait_with_output()
        .map_err(|e| format!("Failed to read Python process output: {}", e))?;

    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr);
        return Err(format!("Python process failed: {}", err));
    }

    let stdout = String::from_utf8_lossy(&output.stdout).to_string();
    Ok(stdout)
}

#[tauri::command]
fn save_svg_file(path: String, content: String) -> Result<String, String> {
    std::fs::write(&path, content)
        .map_err(|e| format!("Failed to save SVG file to {}: {}", path, e))?;
    Ok(path)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_log::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            get_system_status,
            convert_image,
            save_svg_file
        ])
        .run(tauri::generate_context!())
        .expect("error while building tauri application");
}
