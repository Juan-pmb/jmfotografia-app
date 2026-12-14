
$ErrorActionPreference = 'Stop'

# =====================================================
# CONFIGURACION
# =====================================================

$Proyecto = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Proyecto 'backend'
$Servidor = Join-Path $Backend 'dist\server.js'

$PerfilEdge = Join-Path $env:LOCALAPPDATA 'JMfotografia\EdgeProfile'
$Logs = Join-Path $Proyecto 'logs'
$LogArchivo = Join-Path $Logs 'supervisor.log'

$Edge = Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'

New-Item -ItemType Directory -Force -Path $Logs | Out-Null
New-Item -ItemType Directory -Force -Path $PerfilEdge | Out-Null

function Write-Log {
    param([string]$Mensaje)

    $Linea = '[' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '] ' + $Mensaje
    Add-Content -Path $LogArchivo -Value $Linea -Encoding UTF8
}

# =====================================================
# DETECCION DE VENTANAS DE EDGE
# =====================================================

if (-not ('VentanaJMfotografia' -as [type])) {

    Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public class VentanaJMfotografia
{
    private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")]
    private static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(
        IntPtr hWnd,
        out uint processId
    );

    public static bool ExisteVentana(int[] processIds)
    {
        HashSet<int> permitidos = new HashSet<int>(processIds);
        bool encontrada = false;

        EnumWindows(delegate(IntPtr hWnd, IntPtr lParam)
        {
            if (!IsWindowVisible(hWnd))
                return true;

            uint pid;
            GetWindowThreadProcessId(hWnd, out pid);

            if (permitidos.Contains((int)pid))
            {
                encontrada = true;
                return false;
            }

            return true;
        }, IntPtr.Zero);

        return encontrada;
    }
}
'@
}

# =====================================================
# PROTECCION CONTRA DOBLE APERTURA
# =====================================================

$Mutex = [System.Threading.Mutex]::new(
    $false,
    'Local\JMfotografiaERP_Supervisor'
)

$TieneMutex = $false

try {
    $TieneMutex = $Mutex.WaitOne(0)
}
catch [System.Threading.AbandonedMutexException] {
    $TieneMutex = $true
}

if (-not $TieneMutex) {
    Write-Log 'Ya existe un supervisor activo. Se cancela esta apertura.'
    $Mutex.Dispose()
    return
}

Write-Log 'Instancia exclusiva del supervisor adquirida.'

$ProcesoServidor = $null

try {

    Write-Log 'Inicio del supervisor.'

    if (-not (Test-Path $Servidor)) {
        throw 'No existe backend\dist\server.js.'
    }

    if (-not (Test-Path $Edge)) {
        throw 'No se encontro Microsoft Edge.'
    }

    # Comprobar puerto
    $PuertoOcupado = Get-NetTCPConnection `
        -LocalPort 3000 `
        -State Listen `
        -ErrorAction SilentlyContinue

    if ($PuertoOcupado) {
        throw 'El puerto 3000 ya esta ocupado. No se iniciara otro servidor.'
    }

    # =================================================
    # INICIAR BACKEND
    # =================================================

    $ProcesoServidor = Start-Process `
        -FilePath 'node.exe' `
        -ArgumentList ('"' + $Servidor + '"') `
        -WorkingDirectory $Backend `
        -WindowStyle Hidden `
        -PassThru

    Write-Log ('Backend iniciado. PID: ' + $ProcesoServidor.Id)

    # Esperar disponibilidad
    $ServidorListo = $false

    for ($i = 0; $i -lt 30; $i++) {

        Start-Sleep -Seconds 1

        if ($ProcesoServidor.HasExited) {
            throw 'El backend termino durante el inicio.'
        }

        try {
            $Respuesta = Invoke-RestMethod `
                -Uri 'http://localhost:3000/api/salud' `
                -TimeoutSec 2

            if ($Respuesta.estado -eq 'OK') {
                $ServidorListo = $true
                break
            }
        }
        catch {
            # Continuar esperando
        }
    }

    if (-not $ServidorListo) {
        throw 'El backend no respondio dentro de 30 segundos.'
    }

    Write-Log 'Backend disponible.'

    # =================================================
    # ABRIR EDGE
    # =================================================

    $ArgumentosEdge = @(
        '--app=http://localhost:3000'
        ('--user-data-dir="' + $PerfilEdge + '"')
        '--no-first-run'
        '--disable-background-mode'
    )

    Start-Process `
        -FilePath $Edge `
        -ArgumentList $ArgumentosEdge | Out-Null

    Write-Log 'Se solicito abrir JMfotografia en Edge.'

    # =================================================
    # ESPERAR VENTANA ERP
    # =================================================

    $VentanaAbierta = $false

    for ($i = 0; $i -lt 30; $i++) {

        Start-Sleep -Seconds 1

        $ProcesosPerfil = @(
            Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" |
            Where-Object {
                $_.CommandLine -and
                $_.CommandLine.Contains($PerfilEdge)
            }
        )

        $IdsPerfil = @(
            $ProcesosPerfil |
            ForEach-Object { [int]$_.ProcessId }
        )

        if ($IdsPerfil.Count -gt 0) {
            if ([VentanaJMfotografia]::ExisteVentana($IdsPerfil)) {
                $VentanaAbierta = $true
                break
            }
        }

        if ($ProcesoServidor.HasExited) {
            throw 'El backend termino mientras se abria Edge.'
        }
    }

    if (-not $VentanaAbierta) {
        throw 'No se detecto la ventana de JMfotografia en Edge.'
    }

    Write-Log 'Ventana de JMfotografia detectada.'

    # =================================================
    # SUPERVISION Y RECUPERACION
    # =================================================

    while ($true) {

        Start-Sleep -Seconds 2

        # Detectar caida del backend
        if ($ProcesoServidor.HasExited) {

            Write-Log 'ALERTA: El backend termino inesperadamente.'

            $Recuperado = $false

            for ($intento = 1; $intento -le 3; $intento++) {

                Write-Log ('Intento de recuperacion ' + $intento + ' de 3.')

                Start-Sleep -Seconds 3

                $PuertoOcupado = Get-NetTCPConnection `
                    -LocalPort 3000 `
                    -State Listen `
                    -ErrorAction SilentlyContinue

                if ($PuertoOcupado) {
                    Write-Log 'El puerto 3000 continua ocupado.'
                    continue
                }

                try {

                    $ProcesoServidor = Start-Process `
                        -FilePath 'node.exe' `
                        -ArgumentList ('"' + $Servidor + '"') `
                        -WorkingDirectory $Backend `
                        -WindowStyle Hidden `
                        -PassThru

                    Write-Log ('Nuevo backend iniciado. PID: ' + $ProcesoServidor.Id)

                    for ($espera = 0; $espera -lt 15; $espera++) {

                        Start-Sleep -Seconds 1

                        if ($ProcesoServidor.HasExited) {
                            break
                        }

                        try {
                            $Respuesta = Invoke-RestMethod `
                                -Uri 'http://localhost:3000/api/salud' `
                                -TimeoutSec 2

                            if ($Respuesta.estado -eq 'OK') {
                                $Recuperado = $true
                                break
                            }
                        }
                        catch {
                            # Continuar esperando
                        }
                    }

                    if ($Recuperado) {
                        Write-Log 'RECUPERACION EXITOSA. Backend disponible.'
                        break
                    }

                    Write-Log ('El intento ' + $intento + ' no consiguio recuperar el backend.')

                    if (-not $ProcesoServidor.HasExited) {
                        Stop-Process -Id $ProcesoServidor.Id -Force -ErrorAction SilentlyContinue
                        $ProcesoServidor.WaitForExit(5000) | Out-Null
                    }
                }
                catch {
                    Write-Log ('Error durante el intento ' + $intento + ': ' + $_.Exception.Message)
                }
            }

            if (-not $Recuperado) {
                Write-Log 'ERROR CRITICO: Se agotaron los 3 intentos de recuperacion.'
                throw 'No fue posible recuperar el backend.'
            }
        }

        # Detectar cierre de ventana ERP
        $ProcesosPerfil = @(
            Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" |
            Where-Object {
                $_.CommandLine -and
                $_.CommandLine.Contains($PerfilEdge)
            }
        )

        $IdsPerfil = @(
            $ProcesosPerfil |
            ForEach-Object { [int]$_.ProcessId }
        )

        $SigueAbierta = $false

        if ($IdsPerfil.Count -gt 0) {
            $SigueAbierta = [VentanaJMfotografia]::ExisteVentana($IdsPerfil)
        }

        if (-not $SigueAbierta) {
            Write-Log 'Ventana de JMfotografia cerrada.'
            break
        }
    }
}
catch {
    Write-Log ('ERROR: ' + $_.Exception.Message)
}
finally {

    # =================================================
    # CIERRE CONTROLADO DEL BACKEND
    # =================================================

    if ($ProcesoServidor -and -not $ProcesoServidor.HasExited) {

        Write-Log 'Solicitando cierre controlado del backend.'

        $CodigoNode = 'process.kill(Number(process.argv[1]), String.fromCharCode(83,73,71,73,78,84))'

        & node.exe -e $CodigoNode $ProcesoServidor.Id

        $ProcesoServidor.WaitForExit(10000) | Out-Null

        if (-not $ProcesoServidor.HasExited) {
            Write-Log 'Tiempo agotado. Se forzara el cierre del backend.'
            Stop-Process -Id $ProcesoServidor.Id -Force -ErrorAction SilentlyContinue
        }
    }

    Write-Log 'Supervisor finalizado.'

    if ($TieneMutex) {
        $Mutex.ReleaseMutex()
    }

    $Mutex.Dispose()
}
