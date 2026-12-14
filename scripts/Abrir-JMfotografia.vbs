
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")

carpetaScripts = fso.GetParentFolderName(WScript.ScriptFullName)
archivoSupervisor = fso.BuildPath(carpetaScripts, "Iniciar-JMfotografia.ps1")

comando = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & archivoSupervisor & """"

shell.Run comando, 0, False
