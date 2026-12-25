export type Diet = "veg" | "jain" | "eggetarian" | "nonveg";
export type VegType = "veg" | "jain" | "egg" | "eggetarian" | "nonveg" | "non_veg" | string;

export const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"] as const;

export const ALLERGENS: { value: string; label: string }[] = [
  { value: "peanut", label: "Peanut" },
  { value: "tree_nut", label: "Tree nuts" },
  { value: "dairy", label: "Dairy" },
  { value: "gluten", label: "Gluten" },
  { value: "egg", label: "Egg" },
  { value: "soy", label: "Soy" },
  { value: "shellfish", label: "Shellfish" },
];

export interface User {
  id: number | string;
  email: string;
  name: string;
  address: string | null;
  city: string | null;
  lat?: number | null;
  lng?: number | null;
  diet: Diet | null;
  allergens: string[];
  budget: number | null;
}

export interface Dish {
  id: number | string;
  name: string;
  price: number;
  veg_type: VegType;
  spice_level: number;
  allergens: string[];
  eta_minutes?: number;
  allowed: boolean;
  blocked_reason?: string | null;
}

export interface CartItem {
  dish_id: number | string;
  name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  veg_type: VegType;
  spice_level: number;
  allergens: string[];
  allowed: boolean;
  blocked_reason?: string | null;
}

export interface Cart {
  restaurant: { id: number | string; name: string; is_open: boolean } | null;
  items: CartItem[];
  subtotal: number;
  item_count: number;
  eta_minutes: number | null;
  budget: number | null;
  within_budget: boolean;
  needs_extra_confirmation: boolean;
  issues: string[];
}

export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export interface OrderItem {
  dish_id?: number | string;
  name: string;
  quantity: number;
  unit_price?: number;
  line_total?: number;
  price?: number;
}

export interface Order {
  order_id: number | string;
  status: OrderStatus;
  restaurant: { id: number | string; name: string };
  items: OrderItem[];
  total: number;
  address: string;
  eta_minutes: number;
  minutes_remaining: number;
  can_cancel: boolean;
  placed_at: string;
  updated_at: string;
}

export interface RestaurantResult {
  id: number | string;
  name: string;
  cuisine: string;
  rating: number;
  eta_minutes: number;
  distance_km: number;
  matching_dishes: Dish[];
}

export interface OrderPreview {
  confirmation_id: string;
  restaurant: { id: number | string; name: string } | string;
  items: OrderItem[];
  subtotal?: number;
  total: number;
  eta_minutes: number;
  address: string;
  warnings: string[];
  requires_acknowledgement: boolean;
}

export interface ApiErrorBody {
  error: string;
  message: string;
}
