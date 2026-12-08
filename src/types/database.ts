export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "bike_component_statuses": {
                  Row: {
                    "bike_id": number,"checked_at": string,"component_key": string,"component_label": string,"id": number,"note": string | null,"status": string,"user_id": string,"workshop_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bike_id": number,"checked_at"?: string,"component_key": string,"component_label": string,"id"?: never,"note"?: string | null,"status": string,"user_id": string,"workshop_name"?: string | null
                  }
                  Update: {
                    "bike_id"?: number,"checked_at"?: string,"component_key"?: string,"component_label"?: string,"id"?: never,"note"?: string | null,"status"?: string,"user_id"?: string,"workshop_name"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "bike_component_statuses_bike_id_fkey"
      columns: ["bike_id"]
isOneToOne: false
      referencedRelation: "bikes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bike_component_statuses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"bike_types": {
                  Row: {
                    "description": string,"label": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"label": string,"slug": string,"sort_order": number
                  }
                  Update: {
                    "description"?: string,"label"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"bikes": {
                  Row: {
                    "archived_at": string | null,"bike_type_slug": string,"brake_type": string,"brand": string,"created_at": string,"drivetrain_type": string,"id": number,"model": string | null,"nickname": string | null,"odometer_km": number | null,"photo_path": string | null,"strava_gear_id": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"bike_type_slug": string,"brake_type"?: string,"brand": string,"created_at"?: string,"drivetrain_type"?: string,"id"?: never,"model"?: string | null,"nickname"?: string | null,"odometer_km"?: number | null,"photo_path"?: string | null,"strava_gear_id"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "archived_at"?: string | null,"bike_type_slug"?: string,"brake_type"?: string,"brand"?: string,"created_at"?: string,"drivetrain_type"?: string,"id"?: never,"model"?: string | null,"nickname"?: string | null,"odometer_km"?: number | null,"photo_path"?: string | null,"strava_gear_id"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bikes_bike_type_slug_fkey"
      columns: ["bike_type_slug"]
isOneToOne: false
      referencedRelation: "bike_types"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "bikes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"booking_component_reports": {
                  Row: {
                    "booking_id": number,"component_key": string,"component_label": string,"created_at": string,"id": number,"note": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": number,"component_key": string,"component_label": string,"created_at"?: string,"id"?: never,"note"?: string | null,"status": string
                  }
                  Update: {
                    "booking_id"?: number,"component_key"?: string,"component_label"?: string,"created_at"?: string,"id"?: never,"note"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "booking_component_reports_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"bookings": {
                  Row: {
                    "bike_brake_type": string,"bike_brand": string,"bike_drivetrain_type": string,"bike_id": number | null,"bike_model": string | null,"bike_type_slug": string,"booking_code": string,"cancellation_refund_pct": number | null,"cancelled_at": string | null,"completed_at": string | null,"created_at": string,"customer_email": string,"customer_name": string,"customer_phone": string,"estimated_delivery": string,"guest_token": string,"id": number,"mechanic_notes": string | null,"notes": string | null,"payment_method": string,"payment_status": string,"pickup_qr_code": string,"preferred_notification_channel": string,"price_clp": number,"ready_at": string | null,"received_at": string | null,"reschedule_count": number,"scheduled_at": string,"scheduled_date": string,"scheduled_time": string,"service_label": string,"service_slug": string,"status": string,"updated_at": string,"user_id": string | null,"workshop_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bike_brake_type"?: string,"bike_brand": string,"bike_drivetrain_type"?: string,"bike_id"?: number | null,"bike_model"?: string | null,"bike_type_slug": string,"booking_code": string,"cancellation_refund_pct"?: number | null,"cancelled_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"customer_email": string,"customer_name": string,"customer_phone": string,"estimated_delivery": string,"guest_token": string,"id"?: never,"mechanic_notes"?: string | null,"notes"?: string | null,"payment_method"?: string,"payment_status"?: string,"pickup_qr_code": string,"preferred_notification_channel"?: string,"price_clp": number,"ready_at"?: string | null,"received_at"?: string | null,"reschedule_count"?: number,"scheduled_at": string,"scheduled_date": string,"scheduled_time": string,"service_label": string,"service_slug": string,"status"?: string,"updated_at"?: string,"user_id"?: string | null,"workshop_id": number
                  }
                  Update: {
                    "bike_brake_type"?: string,"bike_brand"?: string,"bike_drivetrain_type"?: string,"bike_id"?: number | null,"bike_model"?: string | null,"bike_type_slug"?: string,"booking_code"?: string,"cancellation_refund_pct"?: number | null,"cancelled_at"?: string | null,"completed_at"?: string | null,"created_at"?: string,"customer_email"?: string,"customer_name"?: string,"customer_phone"?: string,"estimated_delivery"?: string,"guest_token"?: string,"id"?: never,"mechanic_notes"?: string | null,"notes"?: string | null,"payment_method"?: string,"payment_status"?: string,"pickup_qr_code"?: string,"preferred_notification_channel"?: string,"price_clp"?: number,"ready_at"?: string | null,"received_at"?: string | null,"reschedule_count"?: number,"scheduled_at"?: string,"scheduled_date"?: string,"scheduled_time"?: string,"service_label"?: string,"service_slug"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string | null,"workshop_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_bike_id_fkey"
      columns: ["bike_id"]
isOneToOne: false
      referencedRelation: "bikes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_bike_type_slug_fkey"
      columns: ["bike_type_slug"]
isOneToOne: false
      referencedRelation: "bike_types"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "bookings_service_slug_fkey"
      columns: ["service_slug"]
isOneToOne: false
      referencedRelation: "service_catalog"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "bookings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_workshop_id_fkey"
      columns: ["workshop_id"]
isOneToOne: false
      referencedRelation: "workshops"
      referencedColumns: ["id"]
    }
                  ]
                },"communes": {
                  Row: {
                    "active": boolean,"label": string,"region": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"label": string,"region"?: string,"slug": string,"sort_order": number
                  }
                  Update: {
                    "active"?: boolean,"label"?: string,"region"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"component_templates": {
                  Row: {
                    "bike_type_slug": string,"component_key": string,"id": number,"label": string,"recommended_interval_km": number | null,"recommended_interval_months": number,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "bike_type_slug": string,"component_key": string,"id"?: never,"label": string,"recommended_interval_km"?: number | null,"recommended_interval_months": number,"sort_order": number
                  }
                  Update: {
                    "bike_type_slug"?: string,"component_key"?: string,"id"?: never,"label"?: string,"recommended_interval_km"?: number | null,"recommended_interval_months"?: number,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "component_templates_bike_type_slug_fkey"
      columns: ["bike_type_slug"]
isOneToOne: false
      referencedRelation: "bike_types"
      referencedColumns: ["slug"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"full_name": string,"id": string,"phone": string | null,"preferred_commune_slug": string | null,"preferred_notification_channel": string,"role": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string,"id": string,"phone"?: string | null,"preferred_commune_slug"?: string | null,"preferred_notification_channel"?: string,"role"?: string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"phone"?: string | null,"preferred_commune_slug"?: string | null,"preferred_notification_channel"?: string,"role"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_preferred_commune_slug_fkey"
      columns: ["preferred_commune_slug"]
isOneToOne: false
      referencedRelation: "communes"
      referencedColumns: ["slug"]
    }
                  ]
                },"service_catalog": {
                  Row: {
                    "category_label": string,"category_slug": string,"estimated_delivery_default": string,"label": string,"short_description": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category_label": string,"category_slug": string,"estimated_delivery_default": string,"label": string,"short_description": string,"slug": string,"sort_order": number
                  }
                  Update: {
                    "category_label"?: string,"category_slug"?: string,"estimated_delivery_default"?: string,"label"?: string,"short_description"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"workshop_blocked_dates": {
                  Row: {
                    "blocked_date": string,"id": number,"reason": string | null,"workshop_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_date": string,"id"?: never,"reason"?: string | null,"workshop_id": number
                  }
                  Update: {
                    "blocked_date"?: string,"id"?: never,"reason"?: string | null,"workshop_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workshop_blocked_dates_workshop_id_fkey"
      columns: ["workshop_id"]
isOneToOne: false
      referencedRelation: "workshops"
      referencedColumns: ["id"]
    }
                  ]
                },"workshop_reviews": {
                  Row: {
                    "booking_id": number,"comment": string | null,"created_at": string,"id": number,"kindness": number,"overall_rating": number,"punctuality": number,"response_time": number,"reviewer_name": string,"trust": number,"user_id": string | null,"work_quality": number,"workshop_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id": number,"comment"?: string | null,"created_at"?: string,"id"?: never,"kindness": number,"overall_rating": number,"punctuality": number,"response_time": number,"reviewer_name": string,"trust": number,"user_id"?: string | null,"work_quality": number,"workshop_id": number
                  }
                  Update: {
                    "booking_id"?: number,"comment"?: string | null,"created_at"?: string,"id"?: never,"kindness"?: number,"overall_rating"?: number,"punctuality"?: number,"response_time"?: number,"reviewer_name"?: string,"trust"?: number,"user_id"?: string | null,"work_quality"?: number,"workshop_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workshop_reviews_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: true
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workshop_reviews_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "workshop_reviews_workshop_id_fkey"
      columns: ["workshop_id"]
isOneToOne: false
      referencedRelation: "workshops"
      referencedColumns: ["id"]
    }
                  ]
                },"workshop_schedules": {
                  Row: {
                    "active": boolean,"capacity": number,"day_of_week": number,"id": number,"slot_time": string,"workshop_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"capacity"?: number,"day_of_week": number,"id"?: never,"slot_time": string,"workshop_id": number
                  }
                  Update: {
                    "active"?: boolean,"capacity"?: number,"day_of_week"?: number,"id"?: never,"slot_time"?: string,"workshop_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workshop_schedules_workshop_id_fkey"
      columns: ["workshop_id"]
isOneToOne: false
      referencedRelation: "workshops"
      referencedColumns: ["id"]
    }
                  ]
                },"workshop_services": {
                  Row: {
                    "active": boolean,"created_at": string,"estimated_delivery": string,"id": number,"includes_description": string,"price_clp": number,"service_slug": string,"updated_at": string,"workshop_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"estimated_delivery": string,"id"?: never,"includes_description"?: string,"price_clp": number,"service_slug": string,"updated_at"?: string,"workshop_id": number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"estimated_delivery"?: string,"id"?: never,"includes_description"?: string,"price_clp"?: number,"service_slug"?: string,"updated_at"?: string,"workshop_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workshop_services_service_slug_fkey"
      columns: ["service_slug"]
isOneToOne: false
      referencedRelation: "service_catalog"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "workshop_services_workshop_id_fkey"
      columns: ["workshop_id"]
isOneToOne: false
      referencedRelation: "workshops"
      referencedColumns: ["id"]
    }
                  ]
                },"workshops": {
                  Row: {
                    "address": string,"all_brands": boolean,"authorized_brands": (string)[],"commune_slug": string,"created_at": string,"description": string | null,"id": number,"max_daily_bikes": number,"min_advance_hours": number,"name": string,"owner_id": string | null,"phone": string | null,"photo_path": string | null,"rating_avg": number,"rejection_reason": string | null,"review_count": number,"slug": string,"status": string,"supported_bike_types": (string)[],"supported_brakes": (string)[],"supported_brands": (string)[],"supported_drivetrains": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"all_brands"?: boolean,"authorized_brands"?: (string)[],"commune_slug": string,"created_at"?: string,"description"?: string | null,"id"?: never,"max_daily_bikes"?: number,"min_advance_hours"?: number,"name": string,"owner_id"?: string | null,"phone"?: string | null,"photo_path"?: string | null,"rating_avg"?: number,"rejection_reason"?: string | null,"review_count"?: number,"slug": string,"status"?: string,"supported_bike_types"?: (string)[],"supported_brakes"?: (string)[],"supported_brands"?: (string)[],"supported_drivetrains"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"all_brands"?: boolean,"authorized_brands"?: (string)[],"commune_slug"?: string,"created_at"?: string,"description"?: string | null,"id"?: never,"max_daily_bikes"?: number,"min_advance_hours"?: number,"name"?: string,"owner_id"?: string | null,"phone"?: string | null,"photo_path"?: string | null,"rating_avg"?: number,"rejection_reason"?: string | null,"review_count"?: number,"slug"?: string,"status"?: string,"supported_bike_types"?: (string)[],"supported_brakes"?: (string)[],"supported_brands"?: (string)[],"supported_drivetrains"?: (string)[],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workshops_commune_slug_fkey"
      columns: ["commune_slug"]
isOneToOne: false
      referencedRelation: "communes"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "workshops_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_review_workshop":
{ Args: { "p_decision": string,"p_reason"?: string,"p_workshop_id": number }; Returns: {
              "status": string,"workshop_id": number
            }[]
                           },
"cancel_booking":
{ Args: { "p_booking_id": number,"p_guest_token"?: string }; Returns: {
              "booking_id": number,"refund_pct": number,"status": string
            }[]
                           },
"claim_guest_booking":
{ Args: { "p_guest_token": string }; Returns: boolean
                           },
"close_booking_with_checklist":
{ Args: { "p_booking_id": number,"p_items": Json,"p_mechanic_notes"?: string }; Returns: {
              "booking_id": number,"pickup_qr_code": string,"status": string
            }[]
                           },
"confirm_pickup_qr":
{ Args: { "p_qr_code": string,"p_workshop_id": number }; Returns: {
              "booking_code": string,"booking_id": number,"customer_name": string,"service_label": string
            }[]
                           },
"create_booking":
{ Args: { "p_bike_brake_type": string,"p_bike_brand": string,"p_bike_drivetrain_type": string,"p_bike_id"?: number,"p_bike_model": string,"p_bike_type_slug": string,"p_customer_email": string,"p_customer_name": string,"p_customer_phone": string,"p_notes"?: string,"p_payment_method"?: string,"p_preferred_notification_channel": string,"p_scheduled_date": string,"p_scheduled_time": string,"p_service_slug": string,"p_workshop_id": number }; Returns: {
              "booking_code": string,"booking_id": number,"guest_token": string,"pickup_qr_code": string
            }[]
                           },
"get_booking_by_token":
{ Args: { "p_token": string }; Returns: {
              "bike_brake_type": string,"bike_brand": string,"bike_drivetrain_type": string,"bike_model": string,"bike_type_slug": string,"booking_code": string,"cancellation_refund_pct": number,"cancelled_at": string,"created_at": string,"customer_email": string,"customer_name": string,"customer_phone": string,"estimated_delivery": string,"guest_token": string,"id": number,"notes": string,"payment_method": string,"payment_status": string,"pickup_qr_code": string,"preferred_notification_channel": string,"price_clp": number,"reschedule_count": number,"scheduled_at": string,"scheduled_date": string,"scheduled_time": string,"service_label": string,"service_slug": string,"status": string,"user_id": string,"workshop_address": string,"workshop_commune_slug": string,"workshop_id": number,"workshop_name": string,"workshop_phone": string,"workshop_slug": string
            }[]
                           },
"get_booking_report_by_token":
{ Args: { "p_token": string }; Returns: Json
                           },
"get_workshop_available_slots":
{ Args: { "p_days"?: number,"p_workshop_id": number }; Returns: {
              "is_available": boolean,"remaining_capacity": number,"slot_date": string,"slot_time": string
            }[]
                           },
"register_workshop":
{ Args: { "p_address": string,"p_all_brands": boolean,"p_authorized_brands": (string)[],"p_commune_slug": string,"p_description": string,"p_name": string,"p_phone": string,"p_photo_path": string,"p_services": Json,"p_supported_bike_types": (string)[],"p_supported_brakes": (string)[],"p_supported_brands": (string)[],"p_supported_drivetrains": (string)[] }; Returns: {
              "status": string,"workshop_id": number,"workshop_slug": string
            }[]
                           },
"reschedule_booking":
{ Args: { "p_booking_id": number,"p_guest_token"?: string,"p_new_date": string,"p_new_time": string }; Returns: {
              "booking_id": number,"reschedule_count": number,"scheduled_date": string,"scheduled_time": string
            }[]
                           },
"submit_workshop_review":
{ Args: { "p_booking_id": number,"p_comment"?: string,"p_guest_token"?: string,"p_kindness": number,"p_punctuality": number,"p_response_time": number,"p_trust": number,"p_work_quality": number }; Returns: {
              "overall_rating": number,"review_id": number
            }[]
                           },
"update_workshop_booking_status":
{ Args: { "p_action": string,"p_booking_id": number }; Returns: {
              "booking_id": number,"status": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
