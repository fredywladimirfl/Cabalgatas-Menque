# Security Specification — Cabalgatas Menque

## 1. Data Invariants
1. **Catálogo (`activities/{activityId}`)**: Solo administradores verificados pueden crear, editar o eliminar actividades. Los visitantes pueden leer únicamente actividades activas (`active == true`). Las listas acotadas (`highlights`) tienen máximo 6 elementos.
2. **Reseñas (`reviews/{reviewId}`)**: Ninguna reseña contiene correos, teléfonos ni direcciones (PII aislada). Solo usuarios con sesión iniciada y correo verificado pueden publicar reseñas con `authorId == request.auth.uid`, calificación entera entre `1` y `5`, y `createdAt == updatedAt == request.time`. Solo el autor puede editar texto/calificación sin alterar `status`, `ownerReply` ni `ownerRepliedAt`. Solo el administrador puede responder (`ownerReply`) u ocultar (`status: 'oculta'`).
3. **Galería (`photos/{photoId}` y `photoMedia/{photoId}`)**: Los metadatos livianos viven en `photos` y las imágenes comprimidas JPEG/WebP (`<= 280000` bytes) en `photoMedia`. Subir una foto tipo `upload` exige un batch atómico que cree ambos documentos (`existsAfter`). Un usuario no puede fijar `isFeatured: true` ni alterar `likeCount` arbitrariamente.
4. **Me gusta (`photoLikes/{likeId}`)**: El ID del documento debe ser `{photoId}_{request.auth.uid}` para impedir votos duplicados. El incremento o decremento de `photos.likeCount` exige un batch atómico validado con `getAfter`/`existsAfter`.
5. **Solicitudes de reserva (`inquiries/{inquiryId}`)**: Contienen PII (`contactEmail`, `phone`, `fullName`). La lectura (`get` y `list`) está estrictamente limitada al solicitante (`requesterId == request.auth.uid`) o al administrador. El estado `cerrada` bloquea modificaciones posteriores salvo por administrador.
6. **Administradores (`admins/{adminUid}`)**: Tabla de solo lectura por documento propio. Ningún cliente puede escribir en `admins`.

## 2. "Dirty Dozen" Adversarial Payloads (Deben devolver `PERMISSION_DENIED`)
1. **Shadow Field en `reviews`**: Crear reseña con campo extra `isVerified: true`.
2. **Identity Spoofing en `reviews`**: Crear reseña con `authorId: "otro_usuario"` distinto a `request.auth.uid`.
3. **Rating fuera de rango en `reviews`**: Crear reseña con `rating: 6` o `rating: "5"`.
4. **Email Spoofing de Admin**: Usuario con `email: "fredywladimirfl@gmail.com"` y `email_verified: false` intentando crear una actividad.
5. **PII Leak en `inquiries`**: Usuario B intentando leer (`get`) o listar (`list`) la solicitud privada creada por Usuario A.
6. **Orphaned Upload en `photos`**: Crear `photos/{id}` con `sourceType: "upload"` y `hasMediaDoc: true` sin crear `photoMedia/{id}` en el mismo batch.
7. **Oversized Media en `photoMedia`**: Subir `dataUrl` de más de 280,000 caracteres o con prefijo no permitido (`data:text/html;...`).
8. **Fake Like Inflation en `photos`**: Actualizar `likeCount` a `999` sin crear un documento `photoLikes/{photoId}_{uid}` en el mismo batch.
9. **Timestamp Manipulation en `reviews`**: Enviar `createdAt` distinto a `request.time` (por ejemplo, una fecha futura).
10. **ID Poisoning**: Escribir en `/reviews/id$invalido!con/espacios` o una cadena mayor a 128 caracteres.
11. **Privilege Escalation en `reviews`**: Autor intentando escribir su propia `ownerReply` o cambiar `status: "publicada"` luego de ser ocultada.
12. **Terminal State Violation en `inquiries`**: Usuario no administrador intentando reabrir o editar una solicitud con `status: "cerrada"`.
