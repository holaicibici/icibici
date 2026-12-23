export type AdminTabKey =
  | "resumen"
  | "talleres"
  | "ciclistas"
  | "equipo"
  | "reservas"
  | "cupones"
  | "resenas"
  | "auditoria";

export interface AdminActionFeedback {
  error?: string;
  success?: string;
}

export interface AdminWorkshopServiceItem {
  service_slug: string;
  price_clp: number;
  estimated_delivery: string | null;
  includes_description: string | null;
  active: boolean;
  is_custom: boolean;
  custom_label: string | null;
  custom_category: string | null;
}

export interface AdminWorkshopOpeningDay {
  open?: string;
  close?: string;
  closed?: boolean;
}

export interface AdminWorkshopItem {
  id: number;
  slug: string;
  owner_id: string | null;
  name: string;
  commune_slug: string;
  address: string;
  phone: string | null;
  description: string | null;
  photo_path: string | null;
  status: string;
  rejection_reason: string | null;
  supported_bike_types: string[];
  supported_brakes: string[];
  supported_drivetrains: string[];
  all_brands: boolean;
  supported_brands: string[];
  authorized_brands: string[];
  opening_hours: Record<string, AdminWorkshopOpeningDay> | null;
  mp_connected: boolean;
  mp_live_mode: boolean;
  max_daily_bikes: number;
  min_advance_hours: number;
  rating_avg: number;
  review_count: number;
  commission_rate_pct: number;
  is_featured: boolean;
  created_at: string;
  services: AdminWorkshopServiceItem[];
}

export interface AdminUserItem {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: "cyclist" | "workshop" | "admin";
  preferred_commune_slug: string | null;
  is_suspended: boolean;
  suspended_reason: string | null;
  suspended_at: string | null;
  created_at: string;
  bikes_count: number;
  bookings_count: number;
  total_spent_clp: number;
  workshop_name: string | null;
  workshop_status: string | null;
}

export interface AdminBikeItem {
  id: number;
  user_id: string;
  nickname: string | null;
  brand: string;
  model: string | null;
  bike_type_slug: string;
  odometer_km: number;
  usage_condition: string;
  archived_at: string | null;
}

export interface AdminBookingItem {
  id: number;
  booking_code: string;
  workshop_id: number;
  workshop_name: string;
  service_label: string;
  original_price_clp: number;
  discount_clp: number;
  coupon_code: string | null;
  price_clp: number;
  platform_fee_clp: number;
  scheduled_date: string;
  scheduled_time: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  bike_brand: string;
  bike_model: string | null;
  bike_type_slug: string;
  status: string;
  payment_status: string;
  pickup_qr_code: string;
  mechanic_notes: string | null;
  admin_notes: string | null;
  created_at: string;
}

export interface AdminCouponItem {
  id: number;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed_clp";
  discount_value: number;
  min_booking_clp: number;
  max_uses: number | null;
  uses_count: number;
  workshop_id: number | null;
  active: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface AdminReviewItem {
  id: number;
  booking_id: number | null;
  workshop_id: number;
  workshop_name: string;
  reviewer_name: string;
  punctuality: number;
  response_time: number;
  work_quality: number;
  kindness: number;
  trust: number;
  overall_rating: number;
  comment: string | null;
  is_hidden: boolean;
  hidden_reason: string | null;
  created_at: string;
}

export interface AdminAuditLogItem {
  id: number;
  admin_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
}
