# NOIR VAULT Agent Desktop Gateway

Pasarela **MCP** (Model Context Protocol) que permite a un cliente de IA autorizado
trabajar con archivos dentro de una carpeta local configurada —por defecto el
Escritorio— mediante stdio. No abre puertos de red. Requiere Node.js 20+.

## Controles de seguridad

| Control | Detalle |
|---|---|
| Comunicación local | Transporte stdio; solo el cliente MCP que configures puede conectarse al proceso. |
| Rutas confinadas | Las operaciones validan componentes con `lstat`, rechazan enlaces simbólicos y no siguen enlaces en búsquedas/listados. |
| Raíz protegida | Se puede listar la raíz, pero no leerla como archivo, sobrescribirla ni eliminarla. |
| Auditoría | El archivo `audit-log.jsonl` no se puede sobrescribir ni borrar mediante herramientas; se abre en modo append y sin seguir enlaces simbólicos cuando el sistema lo soporta. |
| Borrado apagado | `desktop_delete` falla salvo que lo habilites explícitamente. |
| Ejecución de procesos | **Deshabilitada.** No existe la herramienta `desktop_command`; una carpeta de trabajo no es un sandbox del sistema operativo. |
| Límites | Lectura 512 KB/llamada y escritura 2 MB/llamada. |

## Uso directo

```bash
node tools/agent-desktop/server.mjs --root ~/Escritorio
```

Opciones: `--root RUTA` · `--config RUTA` · `--allow-delete`.

Configuración opcional en `~/.agent-desktop.json`:

```json
{
  "root": "/home/tu-usuario/Escritorio",
  "allowDelete": false
}
```

## Conectar un cliente MCP

En la configuración de servidores MCP de tu cliente compatible:

```json
{
  "mcpServers": {
    "desktop": {
      "command": "node",
      "args": [
        "/ruta/al/repo/Kingold/tools/agent-desktop/server.mjs",
        "--root", "/home/tu-usuario/Escritorio"
      ]
    }
  }
}
```

La pasarela ofrece estas herramientas:

| Herramienta | Qué hace |
|---|---|
| `desktop_info` | Ver raíz, plataforma y límites |
| `desktop_list` | Listar directorios |
| `desktop_read` | Leer archivos de texto |
| `desktop_write` | Crear/sobrescribir archivos no protegidos |
| `desktop_search` | Buscar texto dentro de la raíz |
| `desktop_delete` | Borrar, solo si se habilitó explícitamente |

La ejecución de procesos externos permanece deshabilitada hasta disponer de un
sandbox efectivo a nivel de sistema operativo. No debe confundirse la validación
de rutas de archivos con un aislamiento del proceso.

## Pruebas

```bash
npm run test:agent-desktop
```
