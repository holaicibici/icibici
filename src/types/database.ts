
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
            "admin_audit_logs": {
                  Row: {
                    "action": string,"admin_email": string | null,"admin_id": string | null,"created_at": string,"entity_id": string,"entity_type": string,"id": number,"metadata": NonNullable<Json>,"summary": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"admin_email"?: string | null,"admin_id"?: string | null,"created_at"?: string,"entity_id": string,"entity_type": string,"id"?: never,"metadata"?: NonNullable<Json>,"summary": string
                  }
                  Update: {
                    "action"?: string,"admin_email"?: string | null,"admin_id"?: string | null,"created_at"?: string,"entity_id"?: string,"entity_type"?: string,"id"?: never,"metadata"?: NonNullable<Json>,"summary"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_audit_logs_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"bike_component_statuses": {
                  Row: {
                    "action_performed": string | null,"bike_id": number,"checked_at": string,"component_key": string,"component_label": string,"id": number,"last_serviced_at": string | null,"last_serviced_km": number | null,"note": string | null,"recommended_timeframe": string | null,"source": string,"status": string,"user_id": string,"workshop_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action_performed"?: string | null,"bike_id": number,"checked_at"?: string,"component_key": string,"component_label": string,"id"?: never,"last_serviced_at"?: string | null,"last_serviced_km"?: number | null,"note"?: string | null,"recommended_timeframe"?: string | null,"source"?: string,"status": string,"user_id": string,"workshop_name"?: string | null
                  }
                  Update: {
                    "action_performed"?: string | null,"bike_id"?: number,"checked_at"?: string,"component_key"?: string,"component_label"?: string,"id"?: never,"last_serviced_at"?: string | null,"last_serviced_km"?: number | null,"note"?: string | null,"recommended_timeframe"?: string | null,"source"?: string,"status"?: string,"user_id"?: string,"workshop_name"?: string | null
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
                },"bike_transfers": {
                  Row: {
                    "bike_id": number,"created_at": string,"expires_at": string,"from_user_id": string,"id": number,"message": string | null,"responded_at": string | null,"status": string,"to_email": string,"to_user_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bike_id": number,"created_at"?: string,"expires_at": string,"from_user_id": string,"id"?: never,"message"?: string | null,"responded_at"?: string | null,"status"?: string,"to_email": string,"to_user_id": string,"updated_at"?: string
                  }
                  Update: {
                    "bike_id"?: number,"created_at"?: string,"expires_at"?: string,"from_user_id"?: string,"id"?: never,"message"?: string | null,"responded_at"?: string | null,"status"?: string,"to_email"?: string,"to_user_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bike_transfers_bike_id_fkey"
      columns: ["bike_id"]
isOneToOne: false
      referencedRelation: "bikes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bike_transfers_from_user_id_fkey"
      columns: ["from_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bike_transfers_to_user_id_fkey"
      columns: ["to_user_id"]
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
                    "archived_at": string | null,"bike_type_slug": string,"brake_type": string,"brand": string,"created_at": string,"drivetrain_type": string,"equipment_flags": NonNullable<Json>,"id": number,"maintenance_baseline_km": number,"maintenance_started_at": string,"model": string | null,"nickname": string | null,"odometer_km": number | null,"odometer_source": string,"odometer_updated_at": string | null,"photo_path": string | null,"strava_gear_id": string | null,"updated_at": string,"usage_condition": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"bike_type_slug": string,"brake_type"?: string,"brand": string,"created_at"?: string,"drivetrain_type"?: string,"equipment_flags"?: NonNullable<Json>,"id"?: never,"maintenance_baseline_km"?: number,"maintenance_started_at"?: string,"model"?: string | null,"nickname"?: string | null,"odometer_km"?: number | null,"odometer_source"?: string,"odometer_updated_at"?: string | null,"photo_path"?: string | null,"strava_gear_id"?: string | null,"updated_at"?: string,"usage_condition"?: string,"user_id": string
                  }
                  Update: {
                    "archived_at"?: string | null,"bike_type_slug"?: string,"brake_type"?: string,"brand"?: string,"created_at"?: string,"drivetrain_type"?: string,"equipment_flags"?: NonNullable<Json>,"id"?: never,"maintenance_baseline_km"?: number,"maintenance_started_at"?: string,"model"?: string | null,"nickname"?: string | null,"odometer_km"?: number | null,"odometer_source"?: string,"odometer_updated_at"?: string | null,"photo_path"?: string | null,"strava_gear_id"?: string | null,"updated_at"?: string,"usage_condition"?: string,"user_id"?: string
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
                    "action_performed": string | null,"booking_id": number,"component_key": string,"component_label": string,"created_at": string,"id": number,"note": string | null,"recommended_timeframe": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_performed"?: string | null,"booking_id": number,"component_key": string,"component_label": string,"created_at"?: string,"id"?: never,"note"?: string | null,"recommended_timeframe"?: string | null,"status": string
                  }
                  Update: {
                    "action_performed"?: string | null,"booking_id"?: number,"component_key"?: string,"component_label"?: string,"created_at"?: string,"id"?: never,"note"?: string | null,"recommended_timeframe"?: string | null,"status"?: string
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
                    "admin_notes": string | null,"bike_brake_type": string,"bike_brand": string,"bike_drivetrain_type": string,"bike_id": number | null,"bike_model": string | null,"bike_type_slug": string,"booking_code": string,"cancellation_refund_pct": number | null,"cancelled_at": string | null,"completed_at": string | null,"coupon_code": string | null,"created_at": string,"customer_email": string,"customer_name": string,"customer_phone": string,"discount_clp": number,"estimated_delivery": string,"guest_token": string,"id": number,"mechanic_notes": string | null,"mp_init_point": string | null,"mp_payment_id": string | null,"mp_payment_status": string | null,"mp_preference_id": string | null,"mp_refund_id": string | null,"mp_refunded_amount_clp": number,"notes": string | null,"original_price_clp": number | null,"payment_expires_at": string | null,"payment_method": string,"payment_status": string,"pickup_qr_code": string,"platform_fee_clp": number,"preferred_notification_channel": string,"price_clp": number,"ready_at": string | null,"received_at": string | null,"reminder_24h_sent_at": string | null,"reschedule_count": number,"scheduled_at": string,"scheduled_date": string,"scheduled_time": string,"service_label": string,"service_slug": string,"status": string,"updated_at": string,"user_id": string | null,"workshop_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notes"?: string | null,"bike_brake_type"?: string,"bike_brand": string,"bike_drivetrain_type"?: string,"bike_id"?: number | null,"bike_model"?: string | null,"bike_type_slug": string,"booking_code": string,"cancellation_refund_pct"?: number | null,"cancelled_at"?: string | null,"completed_at"?: string | null,"coupon_code"?: string | null,"created_at"?: string,"customer_email": string,"customer_name": string,"customer_phone": string,"discount_clp"?: number,"estimated_delivery": string,"guest_token": string,"id"?: never,"mechanic_notes"?: string | null,"mp_init_point"?: string | null,"mp_payment_id"?: string | null,"mp_payment_status"?: string | null,"mp_preference_id"?: string | null,"mp_refund_id"?: string | null,"mp_refunded_amount_clp"?: number,"notes"?: string | null,"original_price_clp"?: number | null,"payment_expires_at"?: string | null,"payment_method"?: string,"payment_status"?: string,"pickup_qr_code": string,"platform_fee_clp"?: number,"preferred_notification_channel"?: string,"price_clp": number,"ready_at"?: string | null,"received_at"?: string | null,"reminder_24h_sent_at"?: string | null,"reschedule_count"?: number,"scheduled_at": string,"scheduled_date": string,"scheduled_time": string,"service_label": string,"service_slug": string,"status"?: string,"updated_at"?: string,"user_id"?: string | null,"workshop_id": number
                  }
                  Update: {
                    "admin_notes"?: string | null,"bike_brake_type"?: string,"bike_brand"?: string,"bike_drivetrain_type"?: string,"bike_id"?: number | null,"bike_model"?: string | null,"bike_type_slug"?: string,"booking_code"?: string,"cancellation_refund_pct"?: number | null,"cancelled_at"?: string | null,"completed_at"?: string | null,"coupon_code"?: string | null,"created_at"?: string,"customer_email"?: string,"customer_name"?: string,"customer_phone"?: string,"discount_clp"?: number,"estimated_delivery"?: string,"guest_token"?: string,"id"?: never,"mechanic_notes"?: string | null,"mp_init_point"?: string | null,"mp_payment_id"?: string | null,"mp_payment_status"?: string | null,"mp_preference_id"?: string | null,"mp_refund_id"?: string | null,"mp_refunded_amount_clp"?: number,"notes"?: string | null,"original_price_clp"?: number | null,"payment_expires_at"?: string | null,"payment_method"?: string,"payment_status"?: string,"pickup_qr_code"?: string,"platform_fee_clp"?: number,"preferred_notification_channel"?: string,"price_clp"?: number,"ready_at"?: string | null,"received_at"?: string | null,"reminder_24h_sent_at"?: string | null,"reschedule_count"?: number,"scheduled_at"?: string,"scheduled_date"?: string,"scheduled_time"?: string,"service_label"?: string,"service_slug"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string | null,"workshop_id"?: number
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
                },"coupons": {
                  Row: {
                    "active": boolean,"code": string,"created_at": string,"created_by": string | null,"description": string | null,"discount_type": string,"discount_value": number,"expires_at": string | null,"first_booking_only": boolean,"id": number,"max_uses": number | null,"min_booking_clp": number,"requires_auth": boolean,"updated_at": string,"uses_count": number,"workshop_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"discount_type": string,"discount_value": number,"expires_at"?: string | null,"first_booking_only"?: boolean,"id"?: never,"max_uses"?: number | null,"min_booking_clp"?: number,"requires_auth"?: boolean,"updated_at"?: string,"uses_count"?: number,"workshop_id"?: number | null
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"created_at"?: string,"created_by"?: string | null,"description"?: string | null,"discount_type"?: string,"discount_value"?: number,"expires_at"?: string | null,"first_booking_only"?: boolean,"id"?: never,"max_uses"?: number | null,"min_booking_clp"?: number,"requires_auth"?: boolean,"updated_at"?: string,"uses_count"?: number,"workshop_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "coupons_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "coupons_workshop_id_fkey"
      columns: ["workshop_id"]
isOneToOne: false
      referencedRelation: "workshops"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_logs": {
                  Row: {
                    "booking_id": number | null,"channel": string,"created_at": string,"error_message": string | null,"event_type": string,"id": number,"provider_message_id": string | null,"recipient": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: number | null,"channel": string,"created_at"?: string,"error_message"?: string | null,"event_type": string,"id"?: never,"provider_message_id"?: string | null,"recipient": string,"status": string
                  }
                  Update: {
                    "booking_id"?: number | null,"channel"?: string,"created_at"?: string,"error_message"?: string | null,"event_type"?: string,"id"?: never,"provider_message_id"?: string | null,"recipient"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_logs_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_webhook_events": {
                  Row: {
                    "booking_id": number | null,"created_at": string,"error_message": string | null,"event_key": string,"external_id": string,"id": number,"payload": NonNullable<Json>,"processed_at": string | null,"provider": string,"status": string,"topic": string
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: number | null,"created_at"?: string,"error_message"?: string | null,"event_key": string,"external_id": string,"id"?: never,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"provider"?: string,"status"?: string,"topic": string
                  }
                  Update: {
                    "booking_id"?: number | null,"created_at"?: string,"error_message"?: string | null,"event_key"?: string,"external_id"?: string,"id"?: never,"payload"?: NonNullable<Json>,"processed_at"?: string | null,"provider"?: string,"status"?: string,"topic"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_webhook_events_booking_id_fkey"
      columns: ["booking_id"]
isOneToOne: false
      referencedRelation: "bookings"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"full_name": string,"id": string,"is_suspended": boolean,"phone": string | null,"preferred_commune_slug": string | null,"preferred_notification_channel": string,"role": string,"suspended_at": string | null,"suspended_reason": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string,"id": string,"is_suspended"?: boolean,"phone"?: string | null,"preferred_commune_slug"?: string | null,"preferred_notification_channel"?: string,"role"?: string,"suspended_at"?: string | null,"suspended_reason"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"full_name"?: string,"id"?: string,"is_suspended"?: boolean,"phone"?: string | null,"preferred_commune_slug"?: string | null,"preferred_notification_channel"?: string,"role"?: string,"suspended_at"?: string | null,"suspended_reason"?: string | null,"updated_at"?: string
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
                    "booking_id": number | null,"comment": string | null,"created_at": string,"hidden_at": string | null,"hidden_reason": string | null,"id": number,"is_hidden": boolean,"kindness": number,"overall_rating": number,"punctuality": number,"response_time": number,"reviewer_name": string,"trust": number,"user_id": string | null,"work_quality": number,"workshop_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "booking_id"?: number | null,"comment"?: string | null,"created_at"?: string,"hidden_at"?: string | null,"hidden_reason"?: string | null,"id"?: never,"is_hidden"?: boolean,"kindness": number,"overall_rating": number,"punctuality": number,"response_time": number,"reviewer_name": string,"trust": number,"user_id"?: string | null,"work_quality": number,"workshop_id": number
                  }
                  Update: {
                    "booking_id"?: number | null,"comment"?: string | null,"created_at"?: string,"hidden_at"?: string | null,"hidden_reason"?: string | null,"id"?: never,"is_hidden"?: boolean,"kindness"?: number,"overall_rating"?: number,"punctuality"?: number,"response_time"?: number,"reviewer_name"?: string,"trust"?: number,"user_id"?: string | null,"work_quality"?: number,"workshop_id"?: number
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
                    "active": boolean,"created_at": string,"custom_category": string | null,"custom_label": string | null,"estimated_delivery": string,"id": number,"includes_description": string,"is_custom": boolean,"price_clp": number,"service_slug": string,"updated_at": string,"workshop_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"custom_category"?: string | null,"custom_label"?: string | null,"estimated_delivery": string,"id"?: never,"includes_description"?: string,"is_custom"?: boolean,"price_clp": number,"service_slug": string,"updated_at"?: string,"workshop_id": number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"custom_category"?: string | null,"custom_label"?: string | null,"estimated_delivery"?: string,"id"?: never,"includes_description"?: string,"is_custom"?: boolean,"price_clp"?: number,"service_slug"?: string,"updated_at"?: string,"workshop_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "workshop_services_workshop_id_fkey"
      columns: ["workshop_id"]
isOneToOne: false
      referencedRelation: "workshops"
      referencedColumns: ["id"]
    }
                  ]
                },"workshops": {
                  Row: {
                    "address": string,"all_brands": boolean,"authorized_brands": (string)[],"commission_rate_pct": number,"commune_slug": string,"created_at": string,"description": string | null,"id": number,"is_featured": boolean,"max_daily_bikes": number,"min_advance_hours": number,"mp_account_id": string | null,"mp_connected": boolean,"mp_connected_at": string | null,"mp_live_mode": boolean,"name": string,"opening_hours": NonNullable<Json>,"owner_id": string | null,"phone": string | null,"photo_path": string | null,"rating_avg": number,"rejection_reason": string | null,"review_count": number,"slug": string,"status": string,"supported_bike_types": (string)[],"supported_brakes": (string)[],"supported_brands": (string)[],"supported_drivetrains": (string)[],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address": string,"all_brands"?: boolean,"authorized_brands"?: (string)[],"commission_rate_pct"?: number,"commune_slug": string,"created_at"?: string,"description"?: string | null,"id"?: never,"is_featured"?: boolean,"max_daily_bikes"?: number,"min_advance_hours"?: number,"mp_account_id"?: string | null,"mp_connected"?: boolean,"mp_connected_at"?: string | null,"mp_live_mode"?: boolean,"name": string,"opening_hours"?: NonNullable<Json>,"owner_id"?: string | null,"phone"?: string | null,"photo_path"?: string | null,"rating_avg"?: number,"rejection_reason"?: string | null,"review_count"?: number,"slug": string,"status"?: string,"supported_bike_types"?: (string)[],"supported_brakes"?: (string)[],"supported_brands"?: (string)[],"supported_drivetrains"?: (string)[],"updated_at"?: string
                  }
                  Update: {
                    "address"?: string,"all_brands"?: boolean,"authorized_brands"?: (string)[],"commission_rate_pct"?: number,"commune_slug"?: string,"created_at"?: string,"description"?: string | null,"id"?: never,"is_featured"?: boolean,"max_daily_bikes"?: number,"min_advance_hours"?: number,"mp_account_id"?: string | null,"mp_connected"?: boolean,"mp_connected_at"?: string | null,"mp_live_mode"?: boolean,"name"?: string,"opening_hours"?: NonNullable<Json>,"owner_id"?: string | null,"phone"?: string | null,"photo_path"?: string | null,"rating_avg"?: number,"rejection_reason"?: string | null,"review_count"?: number,"slug"?: string,"status"?: string,"supported_bike_types"?: (string)[],"supported_brakes"?: (string)[],"supported_brands"?: (string)[],"supported_drivetrains"?: (string)[],"updated_at"?: string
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
            "admin_create_coupon":
{ Args: { "p_code": string,"p_description": string,"p_discount_type": string,"p_discount_value": number,"p_expires_at"?: string,"p_first_booking_only"?: boolean,"p_max_uses"?: number,"p_min_booking_clp"?: number,"p_requires_auth"?: boolean,"p_workshop_id"?: number }; Returns: {
              "code": string,"coupon_id": number
            }[]
                           },
"admin_dashboard_metrics":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_get_booking_diagnostics":
{ Args: { "p_booking_id": number }; Returns: Json
                           },
"admin_intervene_booking":
{ Args: { "p_action": string,"p_booking_id": number,"p_reason"?: string }; Returns: {
              "booking_id": number,"payment_status": string,"status": string
            }[]
                           },
"admin_list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "bikes_count": number,"bookings_count": number,"created_at": string,"email": string,"full_name": string,"id": string,"is_suspended": boolean,"phone": string,"preferred_commune_slug": string,"role": string,"suspended_at": string,"suspended_reason": string,"total_spent_clp": number,"workshop_name": string,"workshop_status": string
            }[]
                           },
"admin_moderate_review":
{ Args: { "p_hide": boolean,"p_reason"?: string,"p_review_id": number }; Returns: {
              "is_hidden": boolean,"review_id": number,"workshop_rating_avg": number,"workshop_review_count": number
            }[]
                           },
"admin_review_workshop":
{ Args: { "p_decision": string,"p_reason"?: string,"p_workshop_id": number }; Returns: {
              "status": string,"workshop_id": number
            }[]
                           },
"admin_set_user_suspension":
{ Args: { "p_reason"?: string,"p_suspend": boolean,"p_target_user_id": string }; Returns: {
              "is_suspended": boolean,"user_id": string
            }[]
                           },
"admin_toggle_coupon":
{ Args: { "p_active": boolean,"p_coupon_id": number }; Returns: {
              "active": boolean,"coupon_id": number
            }[]
                           },
"admin_update_user_role":
{ Args: { "p_new_role": string,"p_target_user_id": string }; Returns: {
              "role": string,"user_id": string
            }[]
                           },
"admin_update_workshop_profile":
{ Args: { "p_address": string,"p_commune_slug": string,"p_description": string,"p_max_daily_bikes": number,"p_min_advance_hours": number,"p_name": string,"p_phone": string,"p_workshop_id": number }; Returns: {
              "name": string,"workshop_id": number
            }[]
                           },
"admin_update_workshop_settings":
{ Args: { "p_commission_rate_pct": number,"p_is_featured": boolean,"p_workshop_id": number }; Returns: {
              "commission_rate_pct": number,"is_featured": boolean,"workshop_id": number
            }[]
                           },
"cancel_bike_transfer":
{ Args: { "p_transfer_id": number }; Returns: undefined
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
{ Args: { "p_bike_brake_type": string,"p_bike_brand": string,"p_bike_drivetrain_type": string,"p_bike_id"?: number,"p_bike_model": string,"p_bike_type_slug": string,"p_coupon_code"?: string,"p_customer_email": string,"p_customer_name": string,"p_customer_phone": string,"p_initial_payment_status"?: string,"p_notes"?: string,"p_payment_method"?: string,"p_preferred_notification_channel": string,"p_scheduled_date": string,"p_scheduled_time": string,"p_service_slug": string,"p_workshop_id": number }; Returns: {
              "booking_code": string,"booking_id": number,"guest_token": string,"pickup_qr_code": string
            }[]
                           },
"expire_pending_bookings":
{ Args: Record<PropertyKey, never>; Returns: {
              "booking_code": string,"booking_id": number
            }[]
                           },
"get_booking_by_token":
{ Args: { "p_token": string }; Returns: {
              "bike_brake_type": string,"bike_brand": string,"bike_drivetrain_type": string,"bike_model": string,"bike_type_slug": string,"booking_code": string,"cancellation_refund_pct": number,"cancelled_at": string,"coupon_code": string,"created_at": string,"customer_email": string,"customer_name": string,"customer_phone": string,"discount_clp": number,"estimated_delivery": string,"guest_token": string,"id": number,"mp_init_point": string,"mp_payment_status": string,"notes": string,"original_price_clp": number,"payment_expires_at": string,"payment_method": string,"payment_status": string,"pickup_qr_code": string,"platform_fee_clp": number,"preferred_notification_channel": string,"price_clp": number,"reschedule_count": number,"scheduled_at": string,"scheduled_date": string,"scheduled_time": string,"service_label": string,"service_slug": string,"status": string,"user_id": string,"workshop_address": string,"workshop_commune_slug": string,"workshop_id": number,"workshop_name": string,"workshop_phone": string,"workshop_slug": string
            }[]
                           },
"get_booking_report_by_token":
{ Args: { "p_token": string }; Returns: Json
                           },
"get_my_bikes_service_history":
{ Args: Record<PropertyKey, never>; Returns: {
              "bike_id": number,"booking_id": number,"completed_at": string,"component_reports": Json,"is_previous_owner": boolean,"mechanic_notes": string,"scheduled_date": string,"service_label": string,"workshop_commune_slug": string,"workshop_name": string
            }[]
                           },
"get_my_pending_bike_transfers":
{ Args: Record<PropertyKey, never>; Returns: {
              "bike_brake_type": string,"bike_brand": string,"bike_drivetrain_type": string,"bike_id": number,"bike_model": string,"bike_nickname": string,"bike_photo_path": string,"bike_type_slug": string,"completed_services_count": number,"created_at": string,"direction": string,"expires_at": string,"id": number,"message": string,"sender_name": string,"to_email": string
            }[]
                           },
"get_workshop_available_slots":
{ Args: { "p_days"?: number,"p_workshop_id": number }; Returns: {
              "is_available": boolean,"remaining_capacity": number,"slot_date": string,"slot_time": string
            }[]
                           },
"get_workshop_bookings_bike_context":
{ Args: { "p_workshop_id": number }; Returns: Json
                           },
"initiate_bike_transfer":
{ Args: { "p_bike_id": number,"p_message"?: string,"p_recipient_email": string }; Returns: {
              "bike_brand": string,"bike_model": string,"bike_nickname": string,"bike_type_slug": string,"completed_services_count": number,"expires_at": string,"recipient_email": string,"recipient_name": string,"sender_name": string,"transfer_id": number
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
"respond_bike_transfer":
{ Args: { "p_accept": boolean,"p_transfer_id": number }; Returns: {
              "bike_brand": string,"bike_id": number,"bike_model": string,"bike_nickname": string,"from_user_id": string,"old_photo_path": string,"outcome": string,"recipient_name": string,"sender_email": string,"sender_name": string,"to_user_id": string
            }[]
                           },
"save_booking_checklist_draft":
{ Args: { "p_booking_id": number,"p_items": Json,"p_mechanic_notes"?: string }; Returns: number
                           },
"service_disconnect_workshop_mp":
{ Args: { "p_workshop_id": number }; Returns: undefined
                           },
"service_get_workshop_mp_credentials":
{ Args: { "p_workshop_id": number }; Returns: {
              "access_token": string,"expires_at": string,"live_mode": boolean,"mp_user_id": string,"public_key": string,"refresh_token": string,"workshop_id": number
            }[]
                           },
"service_upsert_workshop_mp_credentials":
{ Args: { "p_access_token": string,"p_expires_at"?: string,"p_live_mode"?: boolean,"p_mp_user_id": string,"p_public_key"?: string,"p_refresh_token"?: string,"p_workshop_id": number }; Returns: undefined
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
                           },
"validate_coupon":
{ Args: { "p_code": string,"p_price_clp": number,"p_workshop_id": number }; Returns: {
              "code": string,"discount_clp": number,"discount_type": string,"discount_value": number,"final_price_clp": number,"message": string,"valid": boolean
            }[]
                           },
"workshop_resubmit_application":
{ Args: { "p_address": string,"p_commune_slug": string,"p_description": string,"p_name": string,"p_phone": string,"p_workshop_id": number }; Returns: {
              "status": string,"workshop_id": number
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
