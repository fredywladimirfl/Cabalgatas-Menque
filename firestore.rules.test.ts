import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

const ADMIN_EMAIL = 'fredywladimirfl@gmail.com';
const VALID_DATA_URL = 'data:image/jpeg;base64,' + 'A'.repeat(120);

export async function runSecurityRulesSuite() {
  testEnv = await initializeTestEnvironment({
    projectId: 'integrated-karst-xggh3',
    firestore: {
      rules: readFileSync('firestore.rules', 'utf8'),
    },
  });

  const userA = testEnv.authenticatedContext('user_a', {
    email: 'visitante@ejemplo.cl',
    email_verified: true,
  }).firestore();

  const userB = testEnv.authenticatedContext('user_b', {
    email: 'otro@ejemplo.cl',
    email_verified: true,
  }).firestore();

  const spoofAdmin = testEnv.authenticatedContext('spoof_admin', {
    email: ADMIN_EMAIL,
    email_verified: false,
  }).firestore();

  const realAdmin = testEnv.authenticatedContext('real_admin', {
    email: ADMIN_EMAIL,
    email_verified: true,
  }).firestore();

  // 1. Shadow field in reviews
  await assertFails(
    setDoc(doc(userA, 'reviews', 'rev_1'), {
      authorId: 'user_a',
      authorName: 'Camila Soto',
      authorInitials: 'CS',
      activityCategory: 'cabalgata_trekking',
      rating: 5,
      title: 'Excelente ruta',
      comment: 'Una experiencia inolvidable por el bosque nativo.',
      visitMonth: '2026-12',
      status: 'publicada',
      isVerified: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 2. Identity spoofing in reviews
  await assertFails(
    setDoc(doc(userA, 'reviews', 'rev_2'), {
      authorId: 'user_b',
      authorName: 'Camila Soto',
      authorInitials: 'CS',
      activityCategory: 'equinoterapia',
      rating: 5,
      title: 'Muy buen trato',
      comment: 'Caballos tranquilos y guías pacientes.',
      visitMonth: '2026-12',
      status: 'publicada',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 3. Rating out of range
  await assertFails(
    setDoc(doc(userA, 'reviews', 'rev_3'), {
      authorId: 'user_a',
      authorName: 'Camila Soto',
      authorInitials: 'CS',
      activityCategory: 'paseo_aire_libre',
      rating: 6,
      title: 'Genial',
      comment: 'Paseo muy agradable para toda la familia.',
      visitMonth: '2026-12',
      status: 'publicada',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 4. Unverified admin spoofing
  await assertFails(
    setDoc(doc(spoofAdmin, 'activities', 'act_1'), {
      title: 'Ruta del Atardecer',
      category: 'cabalgata_trekking',
      summary: 'Cabalgata guiada al atardecer entre senderos y vertientes.',
      duration: '2 horas',
      difficulty: 'moderada',
      priceLabel: 'Consultar valor',
      highlights: ['Guía local'],
      sortOrder: 1,
      active: true,
      ownerId: 'spoof_admin',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // Valid inquiry creation & 5. PII leak test
  await assertSucceeds(
    setDoc(doc(userA, 'inquiries', 'inq_1'), {
      requesterId: 'user_a',
      fullName: 'Camila Soto',
      contactEmail: 'visitante@ejemplo.cl',
      phone: '+56 9 1234 5678',
      activityCategory: 'cabalgata_trekking',
      preferredDate: '2027-01-15',
      groupSize: 4,
      message: 'Nos gustaría reservar para el fin de semana.',
      status: 'nueva',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(getDoc(doc(userB, 'inquiries', 'inq_1')));
  await assertSucceeds(getDoc(doc(realAdmin, 'inquiries', 'inq_1')));

  // 6. Orphaned photo upload without photoMedia doc
  await assertFails(
    setDoc(doc(userA, 'photos', 'photo_orphan'), {
      authorId: 'user_a',
      authorName: 'Camila Soto',
      title: 'Atardecer en el valle',
      caption: 'Vista del río.',
      activityCategory: 'cabalgata_trekking',
      sourceType: 'upload',
      externalUrl: '',
      hasMediaDoc: true,
      isFeatured: false,
      status: 'publicada',
      likeCount: 0,
      width: 800,
      height: 600,
      takenMonth: '2026-12',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // Valid atomic upload
  const batch = writeBatch(userA);
  batch.set(doc(userA, 'photos', 'photo_ok'), {
    authorId: 'user_a',
    authorName: 'Camila Soto',
    title: 'Atardecer en el valle',
    caption: 'Vista del río y montañas.',
    activityCategory: 'cabalgata_trekking',
    sourceType: 'upload',
    externalUrl: '',
    hasMediaDoc: true,
    isFeatured: false,
    status: 'publicada',
    likeCount: 0,
    width: 800,
    height: 600,
    takenMonth: '2026-12',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(userA, 'photoMedia', 'photo_ok'), {
    photoId: 'photo_ok',
    authorId: 'user_a',
    mimeType: 'image/jpeg',
    dataUrl: VALID_DATA_URL,
    byteSize: VALID_DATA_URL.length,
    createdAt: serverTimestamp(),
  });
  await assertSucceeds(batch.commit());

  // 7. Oversized media blob
  await assertFails(
    setDoc(doc(userA, 'photoMedia', 'photo_big'), {
      photoId: 'photo_big',
      authorId: 'user_a',
      mimeType: 'image/jpeg',
      dataUrl: 'data:text/html;base64,' + 'A'.repeat(200),
      byteSize: 222,
      createdAt: serverTimestamp(),
    })
  );

  // 8. Fake like inflation without atomic photoLikes doc
  await assertFails(
    updateDoc(doc(userB, 'photos', 'photo_ok'), {
      likeCount: 999,
      updatedAt: serverTimestamp(),
    })
  );

  // 9. Timestamp manipulation
  await assertFails(
    setDoc(doc(userA, 'reviews', 'rev_ts'), {
      authorId: 'user_a',
      authorName: 'Camila Soto',
      authorInitials: 'CS',
      activityCategory: 'equinoterapia',
      rating: 5,
      title: 'Excelente sesión',
      comment: 'Todo muy profesional y cercano.',
      visitMonth: '2026-12',
      status: 'publicada',
      createdAt: new Date('2099-01-01'),
      updatedAt: new Date('2099-01-01'),
    })
  );

  // 10. ID poisoning
  await assertFails(
    setDoc(doc(userA, 'reviews', 'a'.repeat(140)), {
      authorId: 'user_a',
      authorName: 'Camila Soto',
      authorInitials: 'CS',
      activityCategory: 'equinoterapia',
      rating: 5,
      title: 'Excelente',
      comment: 'Muy recomendable para todas las edades.',
      visitMonth: '2026-12',
      status: 'publicada',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 11. Privilege escalation (author sets ownerReply)
  await assertSucceeds(
    setDoc(doc(userA, 'reviews', 'rev_valid'), {
      authorId: 'user_a',
      authorName: 'Camila Soto',
      authorInitials: 'CS',
      activityCategory: 'equinoterapia',
      rating: 5,
      title: 'Sesión muy cálida',
      comment: 'Gran conexión con los caballos y entorno tranquilo.',
      visitMonth: '2026-12',
      status: 'publicada',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(userA, 'reviews', 'rev_valid'), {
      ownerReply: 'Falsa respuesta del dueño',
      ownerRepliedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  );

  // 12. Terminal state locking on closed inquiry
  await assertSucceeds(
    updateDoc(doc(realAdmin, 'inquiries', 'inq_1'), {
      status: 'cerrada',
      adminNotes: 'Atendida por teléfono.',
      updatedAt: serverTimestamp(),
    })
  );
  await assertFails(
    updateDoc(doc(userA, 'inquiries', 'inq_1'), {
      message: 'Intentando modificar una solicitud cerrada',
      updatedAt: serverTimestamp(),
    })
  );

  await assertFails(deleteDoc(doc(userB, 'reviews', 'rev_valid')));

  await testEnv.cleanup();
}
