import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import * as M from './models';

/** Client de l’API REST : une méthode par endpoint des contrôleurs Spring. */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private get<T>(path: string, params?: Record<string, string | boolean | undefined | null>) {
    let p = new HttpParams();
    for (const [k, v] of Object.entries(params ?? {})) if (v !== undefined && v !== null && v !== '') p = p.set(k, String(v));
    return firstValueFrom(this.http.get<T>(this.base + path, { params: p }));
  }
  private post<T>(path: string, body: unknown = {}) { return firstValueFrom(this.http.post<T>(this.base + path, body)); }
  private put<T>(path: string, body: unknown) { return firstValueFrom(this.http.put<T>(this.base + path, body)); }
  private patch<T>(path: string, body: unknown) { return firstValueFrom(this.http.patch<T>(this.base + path, body)); }
  private del(path: string) { return firstValueFrom(this.http.delete<void>(this.base + path)); }

  // ---- Profil ----
  updateProfile(body: { fullName: string; phone: string | null }) { return this.put<M.UserDto>('/me/profile', body); }
  preferences() { return this.get<M.PreferencesDto>('/me/preferences'); }
  savePreferences(body: M.PreferencesDto) { return this.put<M.PreferencesDto>('/me/preferences', body); }

  // ---- Logements ----
  properties() { return this.get<M.PropertyDto[]>('/me/properties'); }
  property(id: string) { return this.get<M.PropertyDto>(`/me/properties/${id}`); }
  claim(code: string, occupancy: M.Occupancy) { return this.post<M.PropertyDto>('/me/properties/claim', { code, occupancy }); }

  // ---- Signalements (résident) ----
  reports(unitId?: string) { return this.get<M.ReportSummaryDto[]>('/me/reports', { unitId }); }
  report(id: string) { return this.get<M.ReportDetailDto>(`/me/reports/${id}`); }
  createReport(body: M.CreateReportRequest) { return this.post<M.ReportDetailDto>('/me/reports', body); }
  reply(id: string, body: string, photos: M.PhotoUpload[]) { return this.post<M.ReportDetailDto>(`/me/reports/${id}/messages`, { body, photos }); }
  feedback(id: string, body: { fixed: boolean; rating?: number | null; comment?: string | null }) {
    return this.post<M.ReportDetailDto>(`/me/reports/${id}/feedback`, body);
  }

  // ---- Notifications et annonces ----
  notifications() { return this.get<M.NotificationDto[]>('/me/notifications'); }
  markRead(id: string) { return this.post<void>(`/me/notifications/${id}/read`); }
  markAllRead() { return this.post<void>('/me/notifications/read-all'); }
  announcements() { return this.get<M.AnnouncementDto[]>('/me/announcements'); }

  // ---- Biens à acquérir ----
  listings(kind?: M.ListingKind | null, transaction?: M.ListingTransaction | null) {
    return this.get<M.ListingDto[]>('/listings', { kind, transaction });
  }
  listing(id: string) { return this.get<M.ListingDto>(`/listings/${id}`); }
  interest(body: M.InterestRequest) { return this.post<void>('/listings/interest', body); }

  // ---- Agence : signalements ----
  agencyReports() { return this.get<M.AgencyReportSummaryDto[]>('/agency/reports'); }
  agencyReport(id: string) { return this.get<M.AgencyReportDetailDto>(`/agency/reports/${id}`); }
  changeStatus(id: string, status: M.ReportStatus, note?: string) {
    return this.post<M.AgencyReportDetailDto>(`/agency/reports/${id}/status`, { status, note: note || null });
  }
  requestInfo(id: string, body: string) { return this.post<M.AgencyReportDetailDto>(`/agency/reports/${id}/info-request`, { body }); }
  dispatch(id: string, technicianId: string, scheduledAt: string, note?: string) {
    return this.post<M.AgencyReportDetailDto>(`/agency/reports/${id}/dispatch`, { technicianId, scheduledAt, note: note || null });
  }
  agencyMessage(id: string, body: string, photos: M.PhotoUpload[]) {
    return this.post<M.AgencyReportDetailDto>(`/agency/reports/${id}/messages`, { body, photos });
  }

  // ---- Agence : résidences ----
  residences() { return this.get<M.ResidenceSummaryDto[]>('/agency/residences'); }
  residence(id: string) { return this.get<M.ResidenceDetailDto>(`/agency/residences/${id}`); }
  createResidence(body: M.ResidenceRequest) { return this.post<M.ResidenceDetailDto>('/admin/residences', body); }
  updateResidence(id: string, body: M.ResidenceRequest) { return this.put<M.ResidenceDetailDto>(`/admin/residences/${id}`, body); }
  deleteResidence(id: string) { return this.del(`/admin/residences/${id}`); }
  addBuilding(residenceId: string, name: string) { return this.post<M.ResidenceDetailDto>(`/admin/residences/${residenceId}/buildings`, { name }); }
  deleteBuilding(id: string) { return this.del(`/admin/buildings/${id}`); }
  addUnit(buildingId: string, body: M.UnitRequest) { return this.post<M.UnitDto>(`/admin/buildings/${buildingId}/units`, body); }
  deleteUnit(id: string) { return this.del(`/admin/units/${id}`); }
  regenerateCode(unitId: string) { return this.post<M.UnitDto>(`/admin/units/${unitId}/regenerate-code`); }
  removeMember(unitId: string, userId: string) { return this.del(`/admin/units/${unitId}/members/${userId}`); }

  // ---- Agence : administration ----
  technicians(all = false) { return this.get<M.TechnicianDto[]>('/agency/technicians', { all }); }
  addTechnician(body: M.TechnicianRequest) { return this.post<M.TechnicianDto>('/agency/technicians', body); }
  setTechnicianActive(id: string, active: boolean) { return this.patch<M.TechnicianDto>(`/agency/technicians/${id}/active`, { active }); }
  agencyAnnouncements() { return this.get<M.AnnouncementDto[]>('/agency/announcements'); }
  publish(body: M.AnnouncementRequest) { return this.post<M.AnnouncementDto>('/agency/announcements', body); }
  deleteAnnouncement(id: string) { return this.del(`/agency/announcements/${id}`); }
  leads() { return this.get<M.LeadDto[]>('/agency/leads'); }
  setLeadHandled(id: string, handled: boolean) { return this.patch<M.LeadDto>(`/agency/leads/${id}/handled`, { handled }); }

  // Administration (rôle ADMIN)
  adminStats() { return this.get<M.AdminStatsDto>('/admin/stats'); }
  accounts() { return this.get<M.AccountDto[]>('/admin/accounts'); }
  setRole(id: string, role: M.Role, agencyId?: string | null) {
    return this.patch<M.AccountDto>(`/admin/accounts/${id}/role`, { role, agencyId: agencyId ?? null });
  }
  assignAgency(id: string, agencyId: string) { return this.patch<M.AccountDto>(`/admin/accounts/${id}/agency`, { agencyId }); }
  agencies() { return this.get<M.AgencyDto[]>('/admin/agencies'); }
  createAgency(body: M.AgencyRequest) { return this.post<M.AgencyDto>('/admin/agencies', body); }
  updateAgency(id: string, body: M.AgencyRequest) { return this.put<M.AgencyDto>(`/admin/agencies/${id}`, body); }
  deleteAgency(id: string) { return this.del(`/admin/agencies/${id}`); }
  agency(id: string) { return this.get<M.AgencyDto>(`/admin/agencies/${id}`); }
  agencyDocuments(id: string) { return this.get<M.AgencyDocumentDto[]>(`/admin/agencies/${id}/documents`); }
  uploadAgencyDocument(id: string, file: File, category: M.AgencyDocumentCategory) {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<M.AgencyDocumentDto>(`${this.base}/admin/agencies/${id}/documents`, form, { params: { category } }));
  }
  /** Contenu d’un document (jeton requis : jamais un lien public). */
  agencyDocumentFile(id: string, documentId: string) {
    return firstValueFrom(this.http.get(`${this.base}/admin/agencies/${id}/documents/${documentId}`, { responseType: 'blob' }));
  }
  deleteAgencyDocument(id: string, documentId: string) { return this.del(`/admin/agencies/${id}/documents/${documentId}`); }
  setAgencyStatus(id: string, active: boolean, reason?: string) {
    return this.patch<M.AgencyDto>(`/admin/agencies/${id}/status`, { active, reason: reason ?? null });
  }
  /** Classeur Excel de toutes les données (sert aussi de modèle d’import). */
  exportWorkbook() { return firstValueFrom(this.http.get(this.base + '/admin/export', { responseType: 'blob' })); }
  importWorkbook(file: File, dryRun: boolean) {
    const form = new FormData();
    form.append('file', file);
    return firstValueFrom(this.http.post<M.ImportReportDto>(this.base + '/admin/import', form, { params: { dryRun } }));
  }
  /** Liste publique, pour l’inscription du personnel. */
  agencyOptions() { return this.get<M.AgencyOptionDto[]>('/auth/agencies'); }
  deleteAccount(id: string) { return this.del(`/admin/accounts/${id}`); }
  loadDemoData() { return this.post<void>('/admin/demo-data'); }
}
