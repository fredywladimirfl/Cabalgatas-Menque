import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { DEFAULT_ACTIVITIES, DEFAULT_ROUTES } from '../data/defaultCatalog';
import {
  ActivityCategory,
  ActivityDifficulty,
  ActivityRecord,
  ADMIN_EMAIL,
  AdminEmailRecord,
  ContentStatus,
  CouponCategoryScope,
  CouponRecord,
  DEFAULT_SITE_SETTINGS,
  DiscountType,
  InquiryRecord,
  InquiryStatus,
  PhotoRecord,
  ReviewRecord,
  RoutePricingItem,
  SiteSettingsRecord,
  VoucherRecord,
  VoucherStatus,
  VoucherThemeId,
} from '../types/menque';
import { db, handleFirestoreError, OperationType } from './firebase';
import { CompressedImageResult } from './imageCompressor';
import {
  createSafeId,
  extractInitials,
  formatClp,
  formatDiscountLabel,
  getCurrentMonthStr,
  getTodayDateStr,
  LIMITS,
  normalizeCouponCode,
  normalizeVoucherCode,
  REGEX,
  sanitizeText,
} from './validation';

const mediaCache = new Map<string, string>();

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

function mapActivity(id: string, data: Record<string, unknown>): ActivityRecord {
  return {
    id,
    title: String(data.title ?? ''),
    category: (data.category as ActivityCategory) ?? 'cabalgata_trekking',
    summary: String(data.summary ?? ''),
    duration: String(data.duration ?? ''),
    difficulty: (data.difficulty as ActivityDifficulty) ?? 'moderada',
    priceLabel: String(data.priceLabel ?? ''),
    highlights: Array.isArray(data.highlights)
      ? data.highlights.map((item) => String(item)).slice(0, LIMITS.highlightsMaxCount)
      : [],
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    active: Boolean(data.active),
    ownerId: String(data.ownerId ?? ''),
  };
}

function mapReview(id: string, data: Record<string, unknown>): ReviewRecord {
  return {
    id,
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? 'Visitante'),
    authorInitials: String(data.authorInitials ?? 'V'),
    activityCategory: (data.activityCategory as ActivityCategory) ?? 'cabalgata_trekking',
    rating: typeof data.rating === 'number' ? Math.min(5, Math.max(1, Math.round(data.rating))) : 5,
    title: String(data.title ?? ''),
    comment: String(data.comment ?? ''),
    visitMonth: String(data.visitMonth ?? getCurrentMonthStr()),
    ownerReply: typeof data.ownerReply === 'string' ? data.ownerReply : undefined,
    ownerRepliedAtMs: data.ownerRepliedAt ? toMillis(data.ownerRepliedAt) : undefined,
    status: (data.status as ContentStatus) ?? 'publicada',
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapPhoto(id: string, data: Record<string, unknown>): PhotoRecord {
  return {
    id,
    authorId: String(data.authorId ?? ''),
    authorName: String(data.authorName ?? 'Visitante'),
    title: String(data.title ?? ''),
    caption: String(data.caption ?? ''),
    activityCategory: (data.activityCategory as ActivityCategory) ?? 'cabalgata_trekking',
    sourceType: data.sourceType === 'url' ? 'url' : 'upload',
    externalUrl: String(data.externalUrl ?? ''),
    hasMediaDoc: Boolean(data.hasMediaDoc),
    isFeatured: Boolean(data.isFeatured),
    status: (data.status as ContentStatus) ?? 'publicada',
    likeCount: typeof data.likeCount === 'number' ? Math.max(0, Math.round(data.likeCount)) : 0,
    width: typeof data.width === 'number' ? data.width : 800,
    height: typeof data.height === 'number' ? data.height : 600,
    takenMonth: String(data.takenMonth ?? getCurrentMonthStr()),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapInquiry(id: string, data: Record<string, unknown>): InquiryRecord {
  return {
    id,
    requesterId: String(data.requesterId ?? ''),
    fullName: String(data.fullName ?? ''),
    contactEmail: String(data.contactEmail ?? ''),
    phone: String(data.phone ?? ''),
    activityCategory: (data.activityCategory as ActivityCategory) ?? 'cabalgata_trekking',
    routeId: typeof data.routeId === 'string' && data.routeId ? data.routeId : undefined,
    routeName: typeof data.routeName === 'string' && data.routeName ? data.routeName : undefined,
    preferredDate: String(data.preferredDate ?? ''),
    preferredTimeSlot:
      typeof data.preferredTimeSlot === 'string' && data.preferredTimeSlot
        ? data.preferredTimeSlot
        : undefined,
    groupSize: typeof data.groupSize === 'number' ? data.groupSize : 1,
    estimatedTotalClp:
      typeof data.estimatedTotalClp === 'number' ? Math.round(data.estimatedTotalClp) : undefined,
    message: String(data.message ?? ''),
    status: (data.status as InquiryStatus) ?? 'nueva',
    adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : undefined,
    couponCode: typeof data.couponCode === 'string' ? data.couponCode : undefined,
    discountType:
      data.discountType === 'percent' || data.discountType === 'fixed'
        ? data.discountType
        : undefined,
    discountValue:
      typeof data.discountValue === 'number' ? data.discountValue : undefined,
    discountLabel: typeof data.discountLabel === 'string' ? data.discountLabel : undefined,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapRoute(id: string, data: Record<string, unknown>): RoutePricingItem {
  const priceValue = typeof data.priceValue === 'number' ? Math.max(0, Math.round(data.priceValue)) : 0;
  return {
    id,
    routeName: String(data.routeName ?? ''),
    duration: String(data.duration ?? ''),
    priceValue,
    priceLabel:
      typeof data.priceLabel === 'string' && data.priceLabel.trim()
        ? data.priceLabel
        : formatClp(priceValue),
    note: typeof data.note === 'string' ? data.note : '',
    category: (data.category as ActivityCategory) ?? 'cabalgata_trekking',
    featured: Boolean(data.featured),
    instagramChoice: Boolean(data.instagramChoice),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    active: data.active !== false,
    ownerId: String(data.ownerId ?? ''),
  };
}

function mapVoucher(id: string, data: Record<string, unknown>): VoucherRecord {
  const statusVal = data.status;
  const status: VoucherStatus =
    statusVal === 'pagado' || statusVal === 'canjeado' || statusVal === 'vencido'
      ? statusVal
      : 'pendiente';
  const themeVal = data.theme;
  const theme: VoucherThemeId =
    themeVal === 'tierra' || themeVal === 'atardecer' ? themeVal : 'bosque';

  return {
    code: String(data.code ?? id),
    experienceLabel: String(data.experienceLabel ?? ''),
    category: (data.category as ActivityCategory) ?? 'cabalgata_trekking',
    amountClp: typeof data.amountClp === 'number' ? Math.max(0, Math.round(data.amountClp)) : 0,
    participants: typeof data.participants === 'number' ? Math.max(1, Math.round(data.participants)) : 1,
    recipientName: typeof data.recipientName === 'string' ? data.recipientName : '',
    senderName: typeof data.senderName === 'string' ? data.senderName : '',
    occasion: typeof data.occasion === 'string' ? data.occasion : '',
    message: typeof data.message === 'string' ? data.message : '',
    theme,
    expiresAt: typeof data.expiresAt === 'string' ? data.expiresAt : '',
    status,
    adminNotes: typeof data.adminNotes === 'string' ? data.adminNotes : undefined,
    createdBy: String(data.createdBy ?? ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function mapCoupon(id: string, data: Record<string, unknown>): CouponRecord {
  return {
    code: String(data.code ?? id),
    description: typeof data.description === 'string' ? data.description : '',
    discountType: data.discountType === 'fixed' ? 'fixed' : 'percent',
    discountValue: typeof data.discountValue === 'number' ? Math.round(data.discountValue) : 0,
    applicableCategory: (data.applicableCategory as CouponCategoryScope) ?? 'todas',
    minGroupSize: typeof data.minGroupSize === 'number' ? Math.max(1, Math.round(data.minGroupSize)) : 1,
    expiresAt: typeof data.expiresAt === 'string' ? data.expiresAt : '',
    maxUses: typeof data.maxUses === 'number' ? Math.max(0, Math.round(data.maxUses)) : 0,
    usedCount: typeof data.usedCount === 'number' ? Math.max(0, Math.round(data.usedCount)) : 0,
    active: Boolean(data.active),
    createdBy: String(data.createdBy ?? ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

// ====================
// Activities
// ====================
export async function fetchActivities(includeInactive = false): Promise<ActivityRecord[]> {
  const path = 'activities';
  try {
    const q = includeInactive
      ? query(collection(db, path), orderBy('sortOrder', 'asc'), orderBy(documentId()), limit(24))
      : query(
          collection(db, path),
          where('active', '==', true),
          orderBy('sortOrder', 'asc'),
          orderBy(documentId()),
          limit(24)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapActivity(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedDefaultActivitiesForAdmin(user: User): Promise<void> {
  const batch = writeBatch(db);
  for (const act of DEFAULT_ACTIVITIES) {
    batch.set(doc(db, 'activities', act.id), {
      title: sanitizeText(act.title, LIMITS.titleMax),
      category: act.category,
      summary: sanitizeText(act.summary, LIMITS.summaryMax),
      duration: sanitizeText(act.duration, LIMITS.durationMax),
      difficulty: act.difficulty,
      priceLabel: sanitizeText(act.priceLabel, LIMITS.priceLabelMax),
      highlights: act.highlights.slice(0, LIMITS.highlightsMaxCount).map((h) => sanitizeText(h, LIMITS.highlightMax)),
      sortOrder: act.sortOrder,
      active: true,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'activities');
  }
}

export async function saveActivity(
  user: User,
  payload: {
    id?: string;
    title: string;
    category: ActivityCategory;
    summary: string;
    duration: string;
    difficulty: ActivityDifficulty;
    priceLabel: string;
    highlights: string[];
    sortOrder: number;
    active: boolean;
  }
): Promise<void> {
  const title = sanitizeText(payload.title, LIMITS.titleMax);
  const summary = sanitizeText(payload.summary, LIMITS.summaryMax);
  const duration = sanitizeText(payload.duration, LIMITS.durationMax);
  const priceLabel = sanitizeText(payload.priceLabel, LIMITS.priceLabelMax);
  const highlights = payload.highlights
    .map((h) => sanitizeText(h, LIMITS.highlightMax))
    .filter(Boolean)
    .slice(0, LIMITS.highlightsMaxCount);

  if (title.length < LIMITS.titleMin) throw new Error('El título debe tener al menos 2 caracteres.');
  if (summary.length < LIMITS.summaryMin) throw new Error('La descripción debe tener al menos 10 caracteres.');

  const isUpdate = Boolean(payload.id && !payload.id.startsWith('default_'));
  const docId = isUpdate && payload.id ? payload.id : createSafeId('act');
  const ref = doc(db, 'activities', docId);

  try {
    if (isUpdate) {
      await updateDoc(ref, {
        title,
        category: payload.category,
        summary,
        duration,
        difficulty: payload.difficulty,
        priceLabel,
        highlights,
        sortOrder: Math.max(0, Math.min(100, payload.sortOrder)),
        active: payload.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        title,
        category: payload.category,
        summary,
        duration,
        difficulty: payload.difficulty,
        priceLabel,
        highlights,
        sortOrder: Math.max(0, Math.min(100, payload.sortOrder)),
        active: payload.active,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, `activities/${docId}`);
  }
}

export async function removeActivity(activityId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'activities', activityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `activities/${activityId}`);
  }
}

// ====================
// Reviews
// ====================
export async function fetchReviews(options?: {
  includeHidden?: boolean;
  category?: ActivityCategory | 'todas';
}): Promise<ReviewRecord[]> {
  const path = 'reviews';
  try {
    const constraints = [];
    if (!options?.includeHidden) {
      constraints.push(where('status', '==', 'publicada'));
    }
    if (options?.category && options.category !== 'todas') {
      constraints.push(where('activityCategory', '==', options.category));
    }
    constraints.push(orderBy('createdAt', 'desc'), orderBy(documentId()), limit(60));
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapReview(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReview(
  user: User,
  payload: {
    authorName: string;
    activityCategory: ActivityCategory;
    rating: number;
    title: string;
    comment: string;
    visitMonth: string;
  }
): Promise<string> {
  const authorName = sanitizeText(payload.authorName || user.displayName || 'Visitante', LIMITS.authorNameMax);
  const title = sanitizeText(payload.title, LIMITS.reviewTitleMax);
  const comment = sanitizeText(payload.comment, LIMITS.commentMax);
  const visitMonth = REGEX.month.test(payload.visitMonth) ? payload.visitMonth : getCurrentMonthStr();
  const rating = Math.round(payload.rating);

  if (authorName.length < LIMITS.authorNameMin) throw new Error('Ingresa tu nombre (mínimo 2 caracteres).');
  if (title.length < LIMITS.reviewTitleMin) throw new Error('El título de la reseña necesita al menos 3 caracteres.');
  if (comment.length < LIMITS.commentMin) throw new Error('Cuéntanos un poco más (mínimo 10 caracteres).');
  if (rating < 1 || rating > 5) throw new Error('Selecciona entre 1 y 5 estrellas.');

  const reviewId = createSafeId('rev');
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      authorId: user.uid,
      authorName,
      authorInitials: extractInitials(authorName),
      activityCategory: payload.activityCategory,
      rating,
      title,
      comment,
      visitMonth,
      status: 'publicada',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reviewId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${reviewId}`);
  }
}

export async function updateOwnReview(
  reviewId: string,
  payload: {
    activityCategory: ActivityCategory;
    rating: number;
    title: string;
    comment: string;
    visitMonth: string;
  }
): Promise<void> {
  const title = sanitizeText(payload.title, LIMITS.reviewTitleMax);
  const comment = sanitizeText(payload.comment, LIMITS.commentMax);
  const visitMonth = REGEX.month.test(payload.visitMonth) ? payload.visitMonth : getCurrentMonthStr();
  const rating = Math.round(payload.rating);

  if (title.length < LIMITS.reviewTitleMin) throw new Error('El título de la reseña necesita al menos 3 caracteres.');
  if (comment.length < LIMITS.commentMin) throw new Error('El comentario necesita al menos 10 caracteres.');

  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      activityCategory: payload.activityCategory,
      rating: Math.min(5, Math.max(1, rating)),
      title,
      comment,
      visitMonth,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function replyToReviewAsAdmin(reviewId: string, replyText: string): Promise<void> {
  const cleaned = sanitizeText(replyText, LIMITS.ownerReplyMax);
  try {
    if (!cleaned) {
      await updateDoc(doc(db, 'reviews', reviewId), {
        ownerReply: deleteField(),
        ownerRepliedAt: deleteField(),
        updatedAt: serverTimestamp(),
      });
      return;
    }
    await updateDoc(doc(db, 'reviews', reviewId), {
      ownerReply: cleaned,
      ownerRepliedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function setReviewStatusAsAdmin(reviewId: string, status: ContentStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function removeReview(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

// ====================
// Photos & Media
// ====================
export async function fetchPhotos(options?: {
  includeHidden?: boolean;
  category?: ActivityCategory | 'todas';
}): Promise<PhotoRecord[]> {
  const path = 'photos';
  try {
    const constraints = [];
    if (!options?.includeHidden) {
      constraints.push(where('status', '==', 'publicada'));
    }
    if (options?.category && options.category !== 'todas') {
      constraints.push(where('activityCategory', '==', options.category));
    }
    constraints.push(orderBy('createdAt', 'desc'), orderBy(documentId()), limit(48));
    const q = query(collection(db, path), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPhoto(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPhotoMediaDataUrl(photo: PhotoRecord): Promise<string | null> {
  if (photo.sourceType === 'url') {
    return photo.externalUrl || null;
  }
  const cached = mediaCache.get(photo.id);
  if (cached) return cached;

  try {
    const snap = await getDoc(doc(db, 'photoMedia', photo.id));
    if (!snap.exists()) return null;
    const dataUrl = snap.data().dataUrl;
    if (typeof dataUrl === 'string' && REGEX.dataUrl.test(dataUrl)) {
      mediaCache.set(photo.id, dataUrl);
      return dataUrl;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `photoMedia/${photo.id}`);
  }
}

export async function fetchUserLikedPhotoIds(userId: string): Promise<Set<string>> {
  const path = 'photoLikes';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', userId),
      limit(120)
    );
    const snap = await getDocs(q);
    const liked = new Set<string>();
    snap.docs.forEach((d) => {
      const pid = d.data().photoId;
      if (typeof pid === 'string') liked.add(pid);
    });
    return liked;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUploadedPhoto(
  user: User,
  payload: {
    authorName: string;
    title: string;
    caption: string;
    activityCategory: ActivityCategory;
    takenMonth: string;
    compressed: CompressedImageResult;
  }
): Promise<string> {
  const authorName = sanitizeText(payload.authorName || user.displayName || 'Visitante', LIMITS.authorNameMax);
  const title = sanitizeText(payload.title, LIMITS.titleMax);
  const caption = sanitizeText(payload.caption, LIMITS.captionMax);
  const takenMonth = REGEX.month.test(payload.takenMonth) ? payload.takenMonth : getCurrentMonthStr();

  if (title.length < LIMITS.titleMin) throw new Error('Ingresa un título para la foto.');
  if (payload.compressed.byteSize > LIMITS.mediaDataUrlMax) {
    throw new Error('La imagen comprimida supera el límite permitido.');
  }

  const photoId = createSafeId('pho');
  const batch = writeBatch(db);
  batch.set(doc(db, 'photos', photoId), {
    authorId: user.uid,
    authorName,
    title,
    caption,
    activityCategory: payload.activityCategory,
    sourceType: 'upload',
    externalUrl: '',
    hasMediaDoc: true,
    isFeatured: false,
    status: 'publicada',
    likeCount: 0,
    width: Math.max(100, Math.min(4000, Math.round(payload.compressed.width))),
    height: Math.max(100, Math.min(4000, Math.round(payload.compressed.height))),
    takenMonth,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'photoMedia', photoId), {
    photoId,
    authorId: user.uid,
    mimeType: payload.compressed.mimeType,
    dataUrl: payload.compressed.dataUrl,
    byteSize: payload.compressed.byteSize,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    mediaCache.set(photoId, payload.compressed.dataUrl);
    return photoId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `photos/${photoId}`);
  }
}

export async function createExternalUrlPhoto(
  user: User,
  payload: {
    authorName: string;
    title: string;
    caption: string;
    activityCategory: ActivityCategory;
    takenMonth: string;
    externalUrl: string;
  }
): Promise<string> {
  const authorName = sanitizeText(payload.authorName || user.displayName || 'Visitante', LIMITS.authorNameMax);
  const title = sanitizeText(payload.title, LIMITS.titleMax);
  const caption = sanitizeText(payload.caption, LIMITS.captionMax);
  const takenMonth = REGEX.month.test(payload.takenMonth) ? payload.takenMonth : getCurrentMonthStr();
  const externalUrl = payload.externalUrl.trim().slice(0, LIMITS.externalUrlMax);

  if (title.length < LIMITS.titleMin) throw new Error('Ingresa un título para la foto.');
  if (!REGEX.httpsUrl.test(externalUrl)) {
    throw new Error('El enlace de la imagen debe comenzar con https://');
  }

  const photoId = createSafeId('pho');
  try {
    await setDoc(doc(db, 'photos', photoId), {
      authorId: user.uid,
      authorName,
      title,
      caption,
      activityCategory: payload.activityCategory,
      sourceType: 'url',
      externalUrl,
      hasMediaDoc: false,
      isFeatured: false,
      status: 'publicada',
      likeCount: 0,
      width: 1200,
      height: 900,
      takenMonth,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return photoId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `photos/${photoId}`);
  }
}

export async function togglePhotoLike(
  user: User,
  photoId: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const likeId = `${photoId}_${user.uid}`;
  const batch = writeBatch(db);
  const likeRef = doc(db, 'photoLikes', likeId);
  const photoRef = doc(db, 'photos', photoId);

  if (currentlyLiked) {
    batch.delete(likeRef);
    batch.update(photoRef, {
      likeCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(likeRef, {
      photoId,
      userId: user.uid,
      createdAt: serverTimestamp(),
    });
    batch.update(photoRef, {
      likeCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return !currentlyLiked;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `photoLikes/${likeId}`);
  }
}

export async function moderatePhotoAsAdmin(
  photoId: string,
  updates: { isFeatured?: boolean; status?: ContentStatus }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'photos', photoId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `photos/${photoId}`);
  }
}

export async function removePhoto(
  user: User,
  photo: PhotoRecord,
  isCurrentlyLiked: boolean
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'photos', photo.id));
  if (photo.hasMediaDoc) {
    batch.delete(doc(db, 'photoMedia', photo.id));
  }
  if (isCurrentlyLiked) {
    batch.delete(doc(db, 'photoLikes', `${photo.id}_${user.uid}`));
  }

  try {
    await batch.commit();
    mediaCache.delete(photo.id);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `photos/${photo.id}`);
  }
}

// ====================
// Inquiries (PII Protected)
// ====================
export async function createInquiry(
  user: User,
  payload: {
    fullName: string;
    contactEmail: string;
    phone: string;
    activityCategory: ActivityCategory;
    routeId?: string;
    routeName?: string;
    preferredDate: string;
    preferredTimeSlot?: string;
    groupSize: number;
    estimatedTotalClp?: number;
    message: string;
    couponCode?: string;
  }
): Promise<string> {
  const fullName = sanitizeText(payload.fullName, LIMITS.titleMax);
  const contactEmail = payload.contactEmail.trim().slice(0, LIMITS.emailMax);
  const phone = payload.phone.trim().slice(0, LIMITS.phoneMax);
  const preferredDate = payload.preferredDate.trim();
  const groupSize = Math.round(payload.groupSize);
  const message = sanitizeText(payload.message, LIMITS.messageMax);

  if (fullName.length < LIMITS.titleMin) throw new Error('Ingresa tu nombre completo.');
  if (!REGEX.email.test(contactEmail)) throw new Error('Ingresa un correo electrónico válido.');
  if (!REGEX.phone.test(phone)) throw new Error('Ingresa un teléfono de contacto válido (solo números, +, -, espacios).');
  if (!REGEX.date.test(preferredDate)) throw new Error('Selecciona una fecha preferida válida.');
  if (groupSize < LIMITS.groupSizeMin || groupSize > LIMITS.groupSizeMax) {
    throw new Error('El grupo debe ser de entre 1 y 30 personas.');
  }
  if (message.length < LIMITS.messageMin) throw new Error('Cuéntanos un poco sobre tu visita (mínimo 5 caracteres).');

  let couponFields: Record<string, unknown> = {};
  if (payload.couponCode && payload.couponCode.trim()) {
    const check = await validateCouponForBooking(
      payload.couponCode,
      payload.activityCategory,
      groupSize
    );
    if (!check.valid) {
      throw new Error(check.reason);
    }
    couponFields = {
      couponCode: check.coupon.code,
      discountType: check.coupon.discountType,
      discountValue: check.coupon.discountValue,
      discountLabel: formatDiscountLabel(check.coupon.discountType, check.coupon.discountValue),
    };
  }

  const optionalBookingFields: Record<string, unknown> = {};
  if (payload.routeId && payload.routeId.trim()) {
    optionalBookingFields.routeId = payload.routeId.trim().slice(0, LIMITS.idMax);
  }
  if (payload.routeName && payload.routeName.trim()) {
    optionalBookingFields.routeName = sanitizeText(payload.routeName, LIMITS.titleMax);
  }
  if (payload.preferredTimeSlot && payload.preferredTimeSlot.trim()) {
    optionalBookingFields.preferredTimeSlot = sanitizeText(
      payload.preferredTimeSlot,
      LIMITS.timeSlotMax
    );
  }
  if (
    typeof payload.estimatedTotalClp === 'number' &&
    Number.isFinite(payload.estimatedTotalClp) &&
    payload.estimatedTotalClp >= 0
  ) {
    optionalBookingFields.estimatedTotalClp = Math.min(
      5000000,
      Math.round(payload.estimatedTotalClp)
    );
  }

  const inquiryId = createSafeId('inq');
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      requesterId: user.uid,
      fullName,
      contactEmail,
      phone,
      activityCategory: payload.activityCategory,
      preferredDate,
      groupSize,
      message,
      status: 'nueva',
      ...optionalBookingFields,
      ...couponFields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return inquiryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `inquiries/${inquiryId}`);
  }
}

export async function fetchMyInquiries(userId: string): Promise<InquiryRecord[]> {
  const path = 'inquiries';
  try {
    const q = query(
      collection(db, path),
      where('requesterId', '==', userId),
      orderBy('createdAt', 'desc'),
      orderBy(documentId()),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapInquiry(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllInquiriesAsAdmin(): Promise<InquiryRecord[]> {
  const path = 'inquiries';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      orderBy(documentId()),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapInquiry(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryAsAdmin(
  inquiryId: string,
  status: InquiryStatus,
  adminNotes: string,
  options?: {
    previousStatus?: InquiryStatus;
    couponCode?: string;
  }
): Promise<void> {
  const cleaned = sanitizeText(adminNotes, LIMITS.adminNotesMax);
  const shouldIncrementCoupon =
    Boolean(options?.couponCode) &&
    status === 'confirmada' &&
    options?.previousStatus !== 'confirmada';

  try {
    if (shouldIncrementCoupon && options?.couponCode) {
      const couponRef = doc(db, 'coupons', options.couponCode);
      const couponSnap = await getDoc(couponRef);
      if (couponSnap.exists()) {
        const batch = writeBatch(db);
        batch.update(doc(db, 'inquiries', inquiryId), {
          status,
          adminNotes: cleaned,
          updatedAt: serverTimestamp(),
        });
        batch.update(couponRef, {
          usedCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        return;
      }
    }

    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      adminNotes: cleaned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${inquiryId}`);
  }
}

// ====================
// Public Site Settings
// ====================
export async function fetchSiteSettings(): Promise<SiteSettingsRecord> {
  const path = 'siteSettings/main';
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'main'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    const data = snap.data();
    return {
      contactName:
        typeof data.contactName === 'string' && data.contactName.trim()
          ? data.contactName
          : DEFAULT_SITE_SETTINGS.contactName,
      contactEmail:
        typeof data.contactEmail === 'string' &&
        data.contactEmail.trim() &&
        data.contactEmail.trim().toLowerCase() !== ADMIN_EMAIL
          ? data.contactEmail
          : DEFAULT_SITE_SETTINGS.contactEmail,
      instagramHandle:
        typeof data.instagramHandle === 'string' && data.instagramHandle.trim()
          ? data.instagramHandle
          : DEFAULT_SITE_SETTINGS.instagramHandle,
      whatsappNumber:
        typeof data.whatsappNumber === 'string' && data.whatsappNumber.trim()
          ? data.whatsappNumber
          : DEFAULT_SITE_SETTINGS.whatsappNumber,
      whatsappMessage:
        typeof data.whatsappMessage === 'string' && data.whatsappMessage
          ? data.whatsappMessage
          : DEFAULT_SITE_SETTINGS.whatsappMessage,
      locationLabel:
        typeof data.locationLabel === 'string' && data.locationLabel.length >= 2
          ? data.locationLabel
          : DEFAULT_SITE_SETTINGS.locationLabel,
      mapQuery:
        typeof data.mapQuery === 'string' && data.mapQuery.length >= 2
          ? data.mapQuery
          : DEFAULT_SITE_SETTINGS.mapQuery,
      meetingNotes: typeof data.meetingNotes === 'string' ? data.meetingNotes : '',
      scheduleText:
        typeof data.scheduleText === 'string'
          ? data.scheduleText
          : DEFAULT_SITE_SETTINGS.scheduleText,
      priceNote:
        typeof data.priceNote === 'string'
          ? data.priceNote
          : DEFAULT_SITE_SETTINGS.priceNote,
      latitude:
        typeof data.latitude === 'number' && data.latitude >= -90 && data.latitude <= 90
          ? data.latitude
          : DEFAULT_SITE_SETTINGS.latitude,
      longitude:
        typeof data.longitude === 'number' && data.longitude >= -180 && data.longitude <= 180
          ? data.longitude
          : DEFAULT_SITE_SETTINGS.longitude,
      blockedDates: Array.isArray(data.blockedDates)
        ? data.blockedDates
            .filter((d): d is string => typeof d === 'string' && REGEX.date.test(d))
            .slice(0, LIMITS.blockedDatesMax)
            .sort()
        : [],
      maxGuestsPerSlot:
        typeof data.maxGuestsPerSlot === 'number' &&
        Number.isInteger(data.maxGuestsPerSlot) &&
        data.maxGuestsPerSlot >= LIMITS.maxGuestsPerSlotMin &&
        data.maxGuestsPerSlot <= LIMITS.maxGuestsPerSlotMax
          ? data.maxGuestsPerSlot
          : DEFAULT_SITE_SETTINGS.maxGuestsPerSlot,
      paymentUrl:
        typeof data.paymentUrl === 'string' &&
        (data.paymentUrl === '' || REGEX.httpsUrl.test(data.paymentUrl))
          ? data.paymentUrl.slice(0, LIMITS.paymentUrlMax)
          : '',
      paymentInstructions:
        typeof data.paymentInstructions === 'string'
          ? data.paymentInstructions.slice(0, LIMITS.paymentInstructionsMax)
          : '',
      trailStopOverrides: Array.isArray(data.trailStopOverrides)
        ? data.trailStopOverrides
            .filter(
              (item): item is { id: string; lat: number; lng: number } =>
                Boolean(item) &&
                typeof item === 'object' &&
                typeof (item as { id?: unknown }).id === 'string' &&
                REGEX.id.test((item as { id: string }).id) &&
                typeof (item as { lat?: unknown }).lat === 'number' &&
                Number.isFinite((item as { lat: number }).lat) &&
                (item as { lat: number }).lat >= -90 &&
                (item as { lat: number }).lat <= 90 &&
                typeof (item as { lng?: unknown }).lng === 'number' &&
                Number.isFinite((item as { lng: number }).lng) &&
                (item as { lng: number }).lng >= -180 &&
                (item as { lng: number }).lng <= 180
            )
            .slice(0, LIMITS.trailStopOverridesMax)
        : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(payload: SiteSettingsRecord): Promise<void> {
  const contactName = sanitizeText(payload.contactName, LIMITS.contactNameMax);
  const contactEmail = payload.contactEmail.trim().toLowerCase().slice(0, LIMITS.emailMax);
  if (contactEmail && !REGEX.email.test(contactEmail)) {
    throw new Error('Ingresa un correo electrónico de contacto válido.');
  }

  const instagramHandle = payload.instagramHandle.trim().slice(0, LIMITS.instagramMax);
  if (
    instagramHandle &&
    !REGEX.instagramHandle.test(instagramHandle) &&
    !REGEX.instagramUrl.test(instagramHandle)
  ) {
    throw new Error(
      'Ingresa un usuario de Instagram válido (ej: @cabalgatasmenque) o un enlace https://instagram.com/...'
    );
  }

  const whatsappNumber = payload.whatsappNumber.trim().slice(0, 25);
  if (whatsappNumber && !REGEX.phone.test(whatsappNumber)) {
    throw new Error('Ingresa un número de WhatsApp válido (solo +, números, espacios o guiones).');
  }
  const locationLabel = sanitizeText(payload.locationLabel, 120);
  const mapQuery = sanitizeText(payload.mapQuery, 140);
  if (locationLabel.length < 2 || mapQuery.length < 2) {
    throw new Error('Ingresa el nombre y búsqueda de ubicación (mínimo 2 caracteres).');
  }

  const docData: Record<string, unknown> = {
    contactName,
    contactEmail,
    instagramHandle,
    whatsappNumber,
    whatsappMessage: sanitizeText(payload.whatsappMessage, 240),
    locationLabel,
    mapQuery,
    meetingNotes: sanitizeText(payload.meetingNotes, 280),
    scheduleText: sanitizeText(payload.scheduleText, 280),
    priceNote: sanitizeText(payload.priceNote, 280),
    updatedAt: serverTimestamp(),
  };

  const hasValidLat =
    typeof payload.latitude === 'number' &&
    Number.isFinite(payload.latitude) &&
    payload.latitude >= -90 &&
    payload.latitude <= 90;
  const hasValidLng =
    typeof payload.longitude === 'number' &&
    Number.isFinite(payload.longitude) &&
    payload.longitude >= -180 &&
    payload.longitude <= 180;

  if (hasValidLat && hasValidLng) {
    docData.latitude = payload.latitude;
    docData.longitude = payload.longitude;
  }

  const blockedDates = Array.isArray(payload.blockedDates)
    ? Array.from(
        new Set(payload.blockedDates.map((d) => d.trim()).filter((d) => REGEX.date.test(d)))
      )
        .sort()
        .slice(0, LIMITS.blockedDatesMax)
    : [];
  docData.blockedDates = blockedDates;

  const rawMaxGuests =
    typeof payload.maxGuestsPerSlot === 'number' && Number.isFinite(payload.maxGuestsPerSlot)
      ? Math.round(payload.maxGuestsPerSlot)
      : DEFAULT_SITE_SETTINGS.maxGuestsPerSlot ?? 10;
  docData.maxGuestsPerSlot = Math.max(
    LIMITS.maxGuestsPerSlotMin,
    Math.min(LIMITS.maxGuestsPerSlotMax, rawMaxGuests)
  );

  const paymentUrl = (payload.paymentUrl ?? '').trim().slice(0, LIMITS.paymentUrlMax);
  if (paymentUrl && !REGEX.httpsUrl.test(paymentUrl)) {
    throw new Error('El enlace de pago debe comenzar con https://');
  }
  docData.paymentUrl = paymentUrl;

  docData.paymentInstructions = sanitizeText(
    payload.paymentInstructions ?? '',
    LIMITS.paymentInstructionsMax
  );

  docData.trailStopOverrides = Array.isArray(payload.trailStopOverrides)
    ? payload.trailStopOverrides
        .filter(
          (item) =>
            REGEX.id.test(item.id) &&
            Number.isFinite(item.lat) &&
            item.lat >= -90 &&
            item.lat <= 90 &&
            Number.isFinite(item.lng) &&
            item.lng >= -180 &&
            item.lng <= 180
        )
        .slice(0, LIMITS.trailStopOverridesMax)
        .map((item) => ({
          id: item.id,
          lat: Number(item.lat.toFixed(6)),
          lng: Number(item.lng.toFixed(6)),
        }))
    : [];

  try {
    await setDoc(doc(db, 'siteSettings', 'main'), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteSettings/main');
  }
}

export function buildWhatsAppHref(number: string, message: string): string | null {
  const digits = number.replace(/\D/g, '');
  if (digits.length < 7) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildInstagramHref(value: string): { href: string; label: string } | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (REGEX.instagramUrl.test(trimmed)) {
    const cleanHandle = trimmed
      .replace(/^https:\/\/(www\.)?instagram\.com\//, '')
      .split(/[/?#]/)[0];
    return {
      href: trimmed,
      label: cleanHandle ? `@${cleanHandle}` : 'Instagram',
    };
  }
  if (REGEX.instagramHandle.test(trimmed)) {
    const handle = trimmed.replace(/^@/, '');
    return {
      href: `https://www.instagram.com/${encodeURIComponent(handle)}/`,
      label: `@${handle}`,
    };
  }
  return null;
}

// ====================
// Delegated Admin Emails
// ====================
export async function fetchAdminEmailsAsAdmin(): Promise<AdminEmailRecord[]> {
  const path = 'adminEmails';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        email: String(data.email ?? d.id),
        label: typeof data.label === 'string' ? data.label : '',
        addedBy: String(data.addedBy ?? ''),
        createdAtMs: toMillis(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminEmailAsAdmin(
  user: User,
  email: string,
  label: string
): Promise<void> {
  const normalized = email.trim().toLowerCase().slice(0, LIMITS.emailMax);
  if (!REGEX.email.test(normalized)) {
    throw new Error('Ingresa un correo Google válido para el nuevo administrador.');
  }
  if (normalized === ADMIN_EMAIL) {
    throw new Error('Ese correo ya corresponde a la cuenta principal del emprendimiento.');
  }
  const cleanLabel = sanitizeText(label, LIMITS.adminLabelMax);

  try {
    await setDoc(doc(db, 'adminEmails', normalized), {
      email: normalized,
      label: cleanLabel,
      addedBy: user.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminEmails/${normalized}`);
  }
}

export async function updateAdminEmailLabelAsAdmin(
  email: string,
  label: string
): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const cleanLabel = sanitizeText(label, LIMITS.adminLabelMax);
  try {
    await updateDoc(doc(db, 'adminEmails', normalized), {
      label: cleanLabel,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `adminEmails/${normalized}`);
  }
}

export async function removeAdminEmailAsAdmin(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  if (normalized === ADMIN_EMAIL) {
    throw new Error('La cuenta principal no puede eliminarse por seguridad.');
  }
  try {
    await deleteDoc(doc(db, 'adminEmails', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `adminEmails/${normalized}`);
  }
}

// ====================
// Discount Coupons / Promo Codes
// ====================
export function checkCouponEligibility(
  coupon: CouponRecord,
  activityCategory: ActivityCategory,
  groupSize: number
): string | null {
  if (!coupon.active) {
    return 'Este código promocional se encuentra pausado.';
  }
  if (coupon.expiresAt && coupon.expiresAt < getTodayDateStr()) {
    return 'Este código promocional ya expiró.';
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    return 'Este código promocional alcanzó el límite máximo de usos.';
  }
  if (coupon.applicableCategory !== 'todas' && coupon.applicableCategory !== activityCategory) {
    return 'Este código no aplica para la actividad seleccionada.';
  }
  if (groupSize < coupon.minGroupSize) {
    return `Este código requiere un mínimo de ${coupon.minGroupSize} ${coupon.minGroupSize === 1 ? 'persona' : 'personas'}.`;
  }
  return null;
}

export async function validateCouponForBooking(
  rawCode: string,
  activityCategory: ActivityCategory,
  groupSize: number
): Promise<{ valid: true; coupon: CouponRecord } | { valid: false; reason: string }> {
  const code = normalizeCouponCode(rawCode);
  if (!REGEX.couponCode.test(code)) {
    return {
      valid: false,
      reason: 'Usa entre 3 y 24 caracteres (solo letras, números, guión o guión bajo).',
    };
  }

  try {
    const snap = await getDoc(doc(db, 'coupons', code));
    if (!snap.exists()) {
      return { valid: false, reason: 'El código ingresado no existe o no está activo.' };
    }
    const coupon = mapCoupon(snap.id, snap.data());
    const problem = checkCouponEligibility(coupon, activityCategory, groupSize);
    if (problem) {
      return { valid: false, reason: problem };
    }
    return { valid: true, coupon };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message.toLowerCase() : '';
    const codeErr =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code).toLowerCase()
        : '';
    if (codeErr.includes('permission-denied') || message.includes('permission')) {
      return { valid: false, reason: 'El código ingresado no existe o no está activo.' };
    }
    return { valid: false, reason: 'No pudimos verificar el código ahora. Intenta nuevamente.' };
  }
}

export async function fetchAllCouponsAsAdmin(): Promise<CouponRecord[]> {
  const path = 'coupons';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      orderBy(documentId()),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapCoupon(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveCouponPayload {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: number;
  applicableCategory: CouponCategoryScope;
  minGroupSize: number;
  expiresAt: string;
  maxUses: number;
  usedCount?: number;
  active: boolean;
}

function validateCouponPayload(payload: SaveCouponPayload) {
  const code = normalizeCouponCode(payload.code);
  if (!REGEX.couponCode.test(code)) {
    throw new Error('El código debe tener entre 3 y 24 caracteres (letras, números, - o _).');
  }
  const description = sanitizeText(payload.description, LIMITS.couponDescMax);
  const discountValue = Math.round(payload.discountValue);
  if (payload.discountType === 'percent') {
    if (discountValue < LIMITS.percentMin || discountValue > LIMITS.percentMax) {
      throw new Error('El porcentaje de descuento debe estar entre 1% y 100%.');
    }
  } else if (discountValue < LIMITS.fixedMin || discountValue > LIMITS.fixedMax) {
    throw new Error('El monto fijo debe estar entre $500 y $200.000 CLP.');
  }

  const minGroupSize = Math.round(payload.minGroupSize);
  if (minGroupSize < LIMITS.groupSizeMin || minGroupSize > LIMITS.groupSizeMax) {
    throw new Error('El mínimo de personas debe estar entre 1 y 30.');
  }

  const expiresAt = payload.expiresAt.trim();
  if (expiresAt && !REGEX.date.test(expiresAt)) {
    throw new Error('Ingresa una fecha de vencimiento válida.');
  }

  const maxUses = Math.round(payload.maxUses);
  if (maxUses < 0 || maxUses > LIMITS.couponMaxUsesCap) {
    throw new Error('El límite de usos debe estar entre 0 (ilimitado) y 10.000.');
  }

  return {
    code,
    description,
    discountType: payload.discountType,
    discountValue,
    applicableCategory: payload.applicableCategory,
    minGroupSize,
    expiresAt,
    maxUses,
    active: payload.active,
  };
}

export async function createCouponAsAdmin(
  user: User,
  payload: SaveCouponPayload
): Promise<void> {
  const clean = validateCouponPayload(payload);
  const ref = doc(db, 'coupons', clean.code);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      throw new Error(`Ya existe un cupón con el código ${clean.code}.`);
    }
    await setDoc(ref, {
      ...clean,
      usedCount: 0,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Ya existe un cupón')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `coupons/${clean.code}`);
  }
}

export async function updateCouponAsAdmin(
  payload: SaveCouponPayload
): Promise<void> {
  const clean = validateCouponPayload(payload);
  const ref = doc(db, 'coupons', clean.code);
  const usedCount = Math.max(0, Math.min(100000, Math.round(payload.usedCount ?? 0)));
  try {
    await updateDoc(ref, {
      description: clean.description,
      discountType: clean.discountType,
      discountValue: clean.discountValue,
      applicableCategory: clean.applicableCategory,
      minGroupSize: clean.minGroupSize,
      expiresAt: clean.expiresAt,
      maxUses: clean.maxUses,
      usedCount,
      active: clean.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `coupons/${clean.code}`);
  }
}

export async function setCouponActiveAsAdmin(
  code: string,
  active: boolean
): Promise<void> {
  const normalized = normalizeCouponCode(code);
  try {
    await updateDoc(doc(db, 'coupons', normalized), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `coupons/${normalized}`);
  }
}

export async function removeCouponAsAdmin(code: string): Promise<void> {
  const normalized = normalizeCouponCode(code);
  try {
    await deleteDoc(doc(db, 'coupons', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${normalized}`);
  }
}

// ====================
// Editable Routes & Pricing
// ====================
export async function fetchRoutes(includeInactive = false): Promise<RoutePricingItem[]> {
  const path = 'routes';
  try {
    const q = includeInactive
      ? query(collection(db, path), orderBy('sortOrder', 'asc'), orderBy(documentId()), limit(30))
      : query(
          collection(db, path),
          where('active', '==', true),
          orderBy('sortOrder', 'asc'),
          orderBy(documentId()),
          limit(30)
        );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapRoute(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedDefaultRoutesForAdmin(user: User): Promise<void> {
  const batch = writeBatch(db);
  DEFAULT_ROUTES.forEach((route, idx) => {
    batch.set(doc(db, 'routes', route.id), {
      routeName: sanitizeText(route.routeName, LIMITS.titleMax),
      duration: sanitizeText(route.duration, LIMITS.durationMax),
      priceValue: Math.max(0, Math.min(LIMITS.routePriceMax, Math.round(route.priceValue))),
      priceLabel: sanitizeText(route.priceLabel || formatClp(route.priceValue), LIMITS.routePriceLabelMax),
      note: sanitizeText(route.note, LIMITS.routeNoteMax),
      category: route.category,
      featured: Boolean(route.featured),
      instagramChoice: Boolean(route.instagramChoice),
      sortOrder: idx + 1,
      active: true,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'routes');
  }
}

export async function saveRoute(
  user: User,
  payload: {
    id?: string;
    routeName: string;
    duration: string;
    priceValue: number;
    priceLabel?: string;
    note: string;
    category: ActivityCategory;
    featured: boolean;
    instagramChoice: boolean;
    sortOrder: number;
    active: boolean;
  }
): Promise<void> {
  const routeName = sanitizeText(payload.routeName, LIMITS.titleMax);
  const duration = sanitizeText(payload.duration, LIMITS.durationMax);
  const priceValue = Math.max(0, Math.min(LIMITS.routePriceMax, Math.round(payload.priceValue)));
  const priceLabel = sanitizeText(
    payload.priceLabel && payload.priceLabel.trim() ? payload.priceLabel : formatClp(priceValue),
    LIMITS.routePriceLabelMax
  );
  const note = sanitizeText(payload.note, LIMITS.routeNoteMax);

  if (routeName.length < LIMITS.titleMin) throw new Error('El nombre de la ruta necesita al menos 2 caracteres.');
  if (duration.length < LIMITS.durationMin) throw new Error('Ingresa la duración (mínimo 2 caracteres).');

  const isUpdate = Boolean(payload.id && !payload.id.startsWith('default_'));
  const docId = isUpdate && payload.id ? payload.id : createSafeId('rte');
  const ref = doc(db, 'routes', docId);

  try {
    if (isUpdate) {
      await updateDoc(ref, {
        routeName,
        duration,
        priceValue,
        priceLabel,
        note,
        category: payload.category,
        featured: payload.featured,
        instagramChoice: payload.instagramChoice,
        sortOrder: Math.max(0, Math.min(100, payload.sortOrder)),
        active: payload.active,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        routeName,
        duration,
        priceValue,
        priceLabel,
        note,
        category: payload.category,
        featured: payload.featured,
        instagramChoice: payload.instagramChoice,
        sortOrder: Math.max(0, Math.min(100, payload.sortOrder)),
        active: payload.active,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, `routes/${docId}`);
  }
}

export async function removeRoute(routeId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'routes', routeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `routes/${routeId}`);
  }
}

// ====================
// Gift Vouchers
// ====================
export async function fetchVoucherByCode(
  rawCode: string
): Promise<{ found: true; voucher: VoucherRecord } | { found: false; reason: string }> {
  const code = normalizeVoucherCode(rawCode);
  if (!REGEX.voucherCode.test(code)) {
    return {
      found: false,
      reason: 'Ingresa un código válido (ej: MQ-7A9K2P).',
    };
  }
  try {
    const snap = await getDoc(doc(db, 'vouchers', code));
    if (!snap.exists()) {
      return { found: false, reason: 'No encontramos un voucher registrado con ese código.' };
    }
    return { found: true, voucher: mapVoucher(snap.id, snap.data()) };
  } catch (error) {
    console.error('Error al consultar voucher:', error);
    return { found: false, reason: 'No pudimos consultar el voucher ahora. Intenta nuevamente.' };
  }
}

export async function registerVoucher(
  user: User,
  payload: {
    code: string;
    experienceLabel: string;
    category: ActivityCategory;
    amountClp: number;
    participants: number;
    recipientName: string;
    senderName: string;
    occasion: string;
    message: string;
    theme: VoucherThemeId;
    expiresAt: string;
  }
): Promise<VoucherRecord> {
  const code = normalizeVoucherCode(payload.code);
  if (!REGEX.voucherCode.test(code)) {
    throw new Error('Código de voucher inválido (mínimo 6 caracteres alfanuméricos).');
  }
  const experienceLabel = sanitizeText(payload.experienceLabel, LIMITS.voucherExpLabelMax);
  if (experienceLabel.length < 2) {
    throw new Error('Selecciona una experiencia válida para el voucher.');
  }
  const amountClp = Math.max(0, Math.min(2000000, Math.round(payload.amountClp)));
  const participants = Math.max(1, Math.min(30, Math.round(payload.participants)));
  const recipientName = sanitizeText(payload.recipientName, LIMITS.voucherNameMax);
  const senderName = sanitizeText(payload.senderName, LIMITS.voucherNameMax);
  const occasion = sanitizeText(payload.occasion, LIMITS.voucherOccasionMax);
  const message = sanitizeText(payload.message, LIMITS.voucherMessageMax);
  const expiresAt = REGEX.date.test(payload.expiresAt.trim()) ? payload.expiresAt.trim() : '';

  const ref = doc(db, 'vouchers', code);
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      throw new Error(`El código ${code} ya está registrado. Genera un nuevo código.`);
    }
    await setDoc(ref, {
      code,
      experienceLabel,
      category: payload.category,
      amountClp,
      participants,
      recipientName,
      senderName,
      occasion,
      message,
      theme: payload.theme,
      expiresAt,
      status: 'pendiente',
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      code,
      experienceLabel,
      category: payload.category,
      amountClp,
      participants,
      recipientName,
      senderName,
      occasion,
      message,
      theme: payload.theme,
      expiresAt,
      status: 'pendiente',
      createdBy: user.uid,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('ya está registrado')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `vouchers/${code}`);
  }
}

export async function fetchAllVouchersAsAdmin(): Promise<VoucherRecord[]> {
  const path = 'vouchers';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      orderBy(documentId()),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapVoucher(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateVoucherStatusAsAdmin(
  code: string,
  status: VoucherStatus,
  adminNotes: string,
  expiresAt?: string
): Promise<void> {
  const normalized = normalizeVoucherCode(code);
  const cleanedNotes = sanitizeText(adminNotes, LIMITS.voucherAdminNotesMax);
  const updateData: Record<string, unknown> = {
    status,
    adminNotes: cleanedNotes,
    updatedAt: serverTimestamp(),
  };
  if (expiresAt !== undefined) {
    updateData.expiresAt = REGEX.date.test(expiresAt.trim()) ? expiresAt.trim() : '';
  }
  try {
    await updateDoc(doc(db, 'vouchers', normalized), updateData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `vouchers/${normalized}`);
  }
}

export async function removeVoucherAsAdmin(code: string): Promise<void> {
  const normalized = normalizeVoucherCode(code);
  try {
    await deleteDoc(doc(db, 'vouchers', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `vouchers/${normalized}`);
  }
}

// ====================
// Aggregated Slot Availability (Non-PII per-date counts)
// ====================
export async function fetchSlotAvailability(dateStr: string): Promise<Record<string, number>> {
  const cleaned = dateStr.trim();
  if (!REGEX.date.test(cleaned)) return {};
  try {
    const snap = await getDoc(doc(db, 'slotAvailability', cleaned));
    if (!snap.exists()) return {};
    const raw = snap.data().slots;
    if (!raw || typeof raw !== 'object') return {};
    const result: Record<string, number> = {};
    Object.entries(raw as Record<string, unknown>).forEach(([slot, count]) => {
      if (typeof count === 'number' && Number.isFinite(count) && count >= 0) {
        result[slot] = Math.round(count);
      }
    });
    return result;
  } catch (error) {
    console.warn('No se pudo consultar disponibilidad por franja:', error);
    return {};
  }
}

export async function syncSlotAvailabilityForDateAsAdmin(
  dateStr: string,
  slots: Record<string, number>
): Promise<void> {
  const cleanedDate = dateStr.trim();
  if (!REGEX.date.test(cleanedDate)) {
    throw new Error('Fecha inválida para sincronizar cupos.');
  }
  const normalizedSlots: Record<string, number> = {};
  Object.entries(slots)
    .slice(0, 10)
    .forEach(([slot, count]) => {
      const safeSlot = slot.trim().slice(0, LIMITS.timeSlotMax);
      const safeCount = Math.max(0, Math.min(200, Math.round(count)));
      if (safeSlot && safeCount > 0) {
        normalizedSlots[safeSlot] = safeCount;
      }
    });

  try {
    await setDoc(doc(db, 'slotAvailability', cleanedDate), {
      date: cleanedDate,
      slots: normalizedSlots,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `slotAvailability/${cleanedDate}`);
  }
}
