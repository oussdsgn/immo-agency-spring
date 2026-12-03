/**
 * Types des échanges avec l’API Spring (miroir des DTO du package com.immoagency.dto).
 * Les énumérations arrivent en MAJUSCULES, comme les enum Java.
 */
export type Role = 'RESIDENT' | 'PENDING_STAFF' | 'AGENT' | 'ADMIN';
export type Occupancy = 'OWNER' | 'TENANT';
export type ReportCategory =
  | 'PLUMBING' | 'WATER_LEAK' | 'ELECTRICITY' | 'HVAC' | 'DOORS_WINDOWS'
  | 'COMMON_AREAS' | 'STRUCTURAL' | 'CLEANING' | 'OTHER';
export type LocationInProperty =
  | 'KITCHEN' | 'BATHROOM' | 'BEDROOM' | 'LIVING_ROOM' | 'BALCONY' | 'ENTRANCE' | 'COMMON_AREA' | 'PARKING' | 'OTHER';
export type Urgency = 'LOW' | 'NORMAL' | 'URGENT';
export type ReportStatus =
  | 'SUBMITTED' | 'UNDER_REVIEW' | 'IN_PROGRESS' | 'AWAITING_RESIDENT' | 'RESOLVED' | 'CLOSED' | 'REJECTED';
export type AuthorKind = 'RESIDENT' | 'AGENCY';
export type ResidentActivity = 'REPLY' | 'FEEDBACK' | 'REOPEN';
export type NotificationType =
  | 'REPORT_SUBMITTED' | 'REPORT_STATUS_CHANGED' | 'INFO_REQUESTED' | 'REPORT_RESOLVED'
  | 'AGENCY_MESSAGE' | 'INTERVENTION_SCHEDULED' | 'ANNOUNCEMENT';
export type ListingKind = 'APARTMENT' | 'HOUSE';
export type ListingTransaction = 'SALE' | 'RENT';
export type ContactPreference = 'PHONE' | 'EMAIL';

export const CATEGORIES: ReportCategory[] = [
  'PLUMBING', 'WATER_LEAK', 'ELECTRICITY', 'HVAC', 'DOORS_WINDOWS', 'COMMON_AREAS', 'STRUCTURAL', 'CLEANING', 'OTHER',
];
export const LOCATIONS: LocationInProperty[] = [
  'KITCHEN', 'BATHROOM', 'BEDROOM', 'LIVING_ROOM', 'BALCONY', 'ENTRANCE', 'COMMON_AREA', 'PARKING', 'OTHER',
];
export const URGENCIES: Urgency[] = ['LOW', 'NORMAL', 'URGENT'];
export const STATUSES: ReportStatus[] = [
  'SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS', 'AWAITING_RESIDENT', 'RESOLVED', 'CLOSED', 'REJECTED',
];
export const OPEN_STATUSES: ReportStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'IN_PROGRESS', 'AWAITING_RESIDENT'];
export const isOpen = (s: ReportStatus) => OPEN_STATUSES.includes(s);

// ---------- Authentification ----------
export interface UserDto {
  id: string; email: string; fullName: string; phone: string | null; role: Role; createdAt: string;
  /** Agence de l’agent (null pour l’administrateur et les résidents). */
  agencyId: string | null; agencyName: string | null;
  /** false : l’agence de l’agent est suspendue (accès à l’espace agence bloqué). */
  agencyActive: boolean;
}
export interface AuthResponse { token: string; user: UserDto }
export interface LoginRequest { email: string; password: string }
export interface RegisterResidentRequest {
  fullName: string; email: string; password: string; phone?: string | null; unitCode?: string | null; occupancy?: Occupancy | null;
}
export interface RegisterStaffRequest { fullName: string; email: string; password: string; agencyId?: string | null }

// ---------- Espace résident ----------
export interface PreferencesDto { reportUpdates: boolean; infoRequests: boolean; announcements: boolean; listings: boolean }
export interface ResidenceContactDto { phone: string | null; email: string | null; manager: string | null; emergencyPhone: string | null; guardPhone: string | null }
export interface PropertyDto {
  id: string; residenceId: string; residenceName: string; buildingName: string; floor: number | null; unit: string;
  address: string; city: string; areaSqm: number | null; rooms: number | null; occupancy: Occupancy;
  palette: string; style: string; floors: number; photo: string | null; contact: ResidenceContactDto; amenities: string[];
  /** Agence qui gère la résidence. */
  agencyName: string | null; agencyPhone: string | null;
}
export interface PhotoUpload { name: string; dataUrl: string }
export interface CreateReportRequest {
  clientId: string; unitId: string; category: ReportCategory; title: string; description: string;
  location: LocationInProperty; urgency: Urgency; photos: PhotoUpload[];
}
export interface EventDto { id: string; status: ReportStatus; at: string; note: string | null; source: AuthorKind; technicianName: string | null; scheduledAt: string | null }
export interface MessageDto { id: string; author: AuthorKind; authorName: string; body: string; at: string; infoRequest: boolean }
export interface PhotoDto { id: string; messageId: string | null; name: string; sizeBytes: number; addedBy: AuthorKind; at: string; dataUrl: string }
export interface FeedbackDto { rating: number | null; comment: string | null; at: string }
export interface ReportSummaryDto {
  id: string; reference: string; unitId: string; residenceName: string; buildingName: string; unitNumber: string;
  category: ReportCategory; title: string; status: ReportStatus; urgency: Urgency; location: LocationInProperty; createdAt: string; updatedAt: string;
  /** Date de l’avis du résident (null tant qu’il n’a pas répondu). */
  feedbackAt: string | null;
}
export interface ReportDetailDto extends ReportSummaryDto {
  unitFloor: number | null; description: string; technicianName: string | null; scheduledAt: string | null;
  feedback: FeedbackDto | null; events: EventDto[]; messages: MessageDto[]; photos: PhotoDto[];
}
export interface NotificationDto {
  id: string; type: NotificationType; at: string; read: boolean; reportId: string | null; unitId: string | null;
  status: ReportStatus | null; announcementId: string | null;
}
export interface AnnouncementDto {
  /** residenceId nul : toutes les résidences de l’agence ; agencyId nul aussi : toutes les agences. */
  id: string; residenceId: string | null; residenceName: string | null; agencyId: string | null; agencyName: string | null; titleFr: string; titleAr: string; bodyFr: string; bodyAr: string; important: boolean; publishedAt: string;
  recipients: number;
}
export interface ListingDto {
  id: string; titleFr: string; titleAr: string; descriptionFr: string; descriptionAr: string; kind: ListingKind; transaction: ListingTransaction;
  city: string; district: string | null; areaSqm: number | null; rooms: number | null; bedrooms: number | null; price: number | null;
  features: string[]; palette: string; style: string; floors: number; photo: string | null; agencyName: string | null;
}
export interface InterestRequest {
  listingId: string; name: string; phone: string; email?: string | null; message?: string | null; preferredContact: ContactPreference;
}

// ---------- Espace agence ----------
export interface AgencyReportSummaryDto {
  id: string; reference: string; title: string; category: ReportCategory; urgency: Urgency; status: ReportStatus;
  createdAt: string; updatedAt: string; scheduledAt: string | null; feedbackRating: number | null; feedbackAt: string | null; resolvedAt: string | null;
  assigneeId: string | null; assigneeName: string | null; unitId: string; unitNumber: string; unitFloor: number | null; buildingName: string;
  residenceId: string; residenceName: string; residentName: string; residentPhone: string | null; residentEmail: string;
  residentActivity: ResidentActivity | null; residentActivityAt: string | null; agencyId: string; agencyName: string;
}
export interface AgencyReportDetailDto {
  summary: AgencyReportSummaryDto; description: string; location: LocationInProperty; feedbackComment: string | null;
  allowedTransitions: ReportStatus[]; events: EventDto[]; messages: MessageDto[]; photos: PhotoDto[];
}
export interface ResidenceRequest {
  name: string; address?: string; city?: string; managerName?: string; phone?: string; email?: string;
  emergencyPhone?: string; guardPhone?: string; amenities?: string[]; palette?: string; style?: string; floors?: number; photo?: string | null; agencyId?: string | null;
  /** Photo importée (data URL JPEG/PNG/WebP, 2 Mo max) ; remplace la photo proposée. */
  photoData?: string | null;
}
export interface ResidenceSummaryDto {
  id: string; name: string; address: string; city: string; palette: string; style: string; floors: number; photo: string | null;
  agencyId: string; agencyName: string; buildingCount: number; unitCount: number; openReports: number; residentCount: number;
}
export interface MemberDto { userId: string; fullName: string; email: string; phone: string | null; occupancy: Occupancy }
export interface UnitDto { id: string; floor: number | null; number: string; areaSqm: number | null; rooms: number | null; accessCode: string; occupants: MemberDto[] }
export interface BuildingDto { id: string; name: string; units: UnitDto[] }
export interface ResidenceDetailDto {
  id: string; name: string; address: string; city: string; managerName: string | null; phone: string | null; email: string | null;
  emergencyPhone: string | null; guardPhone: string | null; amenities: string[]; palette: string; style: string; floors: number; photo: string | null;
  agencyId: string; agencyName: string; buildings: BuildingDto[];
}
export interface UnitRequest { number: string; floor?: number | null; areaSqm?: number | null; rooms?: number | null }
export interface TechnicianDto { id: string; name: string; trade: ReportCategory; phone: string | null; company: string | null; active: boolean; agencyId: string; agencyName: string }
export interface TechnicianRequest { name: string; trade: ReportCategory; phone?: string; company?: string; agencyId?: string | null }
export interface AccountDto { id: string; fullName: string; email: string; phone: string | null; role: Role; createdAt: string; units: number; reports: number;
  /** Agence de l’agent, ou agence(s) des résidences du résident. */
  agencyId: string | null; agencyName: string | null;
  /** Résident importé qui n’a pas encore activé son compte. */
  invited: boolean;
}
export interface AdminStatsDto {
  accounts: Record<Role, number>; agencies: number; residences: number; buildings: number; units: number; occupiedUnits: number;
  reports: Record<ReportStatus, number>; activeTechnicians: number; publishedListings: number; openLeads: number;
}
export interface AnnouncementRequest { residenceId: string | null; agencyId?: string | null; titleFr: string; titleAr: string; bodyFr: string; bodyAr: string; important: boolean }
export interface LeadDto {
  id: string; listingId: string; listingTitle: string; listingCity: string; name: string; phone: string; email: string | null;
  message: string | null; preferredContact: ContactPreference; handled: boolean; at: string; agencyName: string | null;
}
/** Fiche client d’une agence (nos clients) : coordonnées, identité légale, interlocuteur, contrat, images. */
export interface AgencyProfile {
  name: string; city: string; phone: string | null; email: string | null; address: string | null; website: string | null;
  legalName: string | null; legalForm: string | null; rcNumber: string | null; nif: string | null; nis: string | null; taxArticle: string | null;
  legalRepName: string | null; legalRepTitle: string | null;
  contactName: string | null; contactPhone: string | null; contactEmail: string | null;
  contractNumber: string | null; contractPlan: string | null; contractStart: string | null; contractEnd: string | null; contractAutoRenew: boolean;
  monthlyFee: number | null; billingEmail: string | null; notes: string | null;
}
export interface AgencyDto extends AgencyProfile {
  id: string; createdAt: string;
  /** Version de l’image (horodatage) ; null sans image. */
  logoVersion: number | null; coverVersion: number | null;
  active: boolean; suspendedAt: string | null; suspensionReason: string | null;
  residences: number; units: number; residents: number; agents: number; openReports: number; documents: number;
}
export type AgencyRequest = Partial<AgencyProfile> & {
  name: string; logoData?: string | null; coverData?: string | null; removeLogo?: boolean; removeCover?: boolean;
};
export type AgencyDocumentCategory = 'CONTRACT' | 'AMENDMENT' | 'LEGAL' | 'INVOICE' | 'OTHER';
export interface AgencyDocumentDto {
  id: string; name: string; category: AgencyDocumentCategory; contentType: string; sizeBytes: number; uploadedAt: string; uploadedBy: string | null;
}
export interface AgencyOptionDto { id: string; name: string; city: string }
export interface ImportReportDto {
  /** false : aperçu ou erreurs — rien n’a été enregistré. */
  applied: boolean;
  sheets: { sheet: string; created: number; updated: number }[];
  errors: { sheet: string; row: number; message: string }[];
}

/** Corps d’erreur ProblemDetail renvoyé par GlobalExceptionHandler. */
export interface ApiProblem { status: number; code?: string; detail?: string; fields?: Record<string, string> }
