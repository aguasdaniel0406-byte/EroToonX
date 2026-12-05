# EroToonX 3.0 — paquete limpio de pruebas

No sustituir la web activa con este paquete. No es una versión final de producción.

## Paso inicial
1. Descargar una copia del repositorio actual y conservarla de forma privada. Verificar los respaldos de D1 y R2 independientemente.
2. Crear una rama de prueba (o un repositorio privado nuevo). Extraer este ZIP en la raíz de esa rama/repositorio. No eliminar main ni conectar a un despliegue automático de producción.
3. Abrir public/index.html localmente para ver la demo 2.9. public/panel.html es el prototipo administrativo local, con datos ficticios. No introducir información real.

## Cloudflare (solo entorno de prueba)
- Worker independiente `erotoonx-3-pruebas`. No tiene dominio, D1 ni R2 de producción. workers.dev y preview URLs están desactivados.
- Configurar una dirección de prueba independiente y una aplicación Access que proteja el panel y API. Autorizar solo al propietario. Configurar MFA cuando proceda.
- Variables en Cloudflare: ACCESS_ISSUER (URL del equipo de Access sin barra final), ACCESS_AUD (audiencia de la aplicación de prueba), ADMIN_ROLES (JSON privado con correo autorizado y rol owner). No guardar credenciales en GitHub. La validación deniega por defecto si falta configuración.
- Las rutas administrativas se comprueban antes de entregar los archivos. El único endpoint administrativo disponible es un diagnóstico de prueba. La edición de la demo sigue siendo local y simulada.
- Ejecutar `npm test` con Node 22. Validar acceso desde incógnito y comprobar que /panel.html no entrega el prototipo. No se ha probado un despliegue remoto.

## Pendientes antes de producción
Conectar un entorno aislado D1/R2, diseñar y probar migración con copia restaurable, completar gestión de denuncias, permisos por operación, verificación de edad efectiva cuando sea exigida y revisión de cumplimiento. Las zonas de publicidad son marcadores; no se han conectado redes. No se incluyen contenidos explícitos, datos reales, secretos, backups ni pipelines de producción.

Documentación oficial: https://developers.cloudflare.com/workers/wrangler/configuration/ y https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
