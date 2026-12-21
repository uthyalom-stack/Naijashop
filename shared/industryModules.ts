export const INDUSTRY_MODULE_KINDS = ["catalogue", "inventory", "services", "appointments", "orders", "staff", "records", "enquiries", "content"] as const;
export type IndustryModuleKind = (typeof INDUSTRY_MODULE_KINDS)[number];

export const INDUSTRY_FIELD_TYPES = ["text", "textarea", "number", "currency", "date", "datetime", "select", "boolean", "email", "phone", "url"] as const;
export type IndustryFieldType = (typeof INDUSTRY_FIELD_TYPES)[number];

export type IndustryField = {
  key: string;
  label: string;
  type: IndustryFieldType;
  required?: boolean;
  placeholder?: string;
  help?: string;
  options?: Array<{ value: string; label: string }>;
  min?: number;
  max?: number;
  step?: number;
};

export type IndustryStatusTone = "neutral" | "green" | "amber" | "red" | "blue" | "purple";
export type IndustryStatus = { value: string; label: string; tone: IndustryStatusTone };

export type IndustryMetric = {
  label: string;
  aggregation: "count" | "active" | "completed" | "upcoming" | "sum";
};

export type IndustryModuleDefinition = {
  key: string;
  label: string;
  kind: IndustryModuleKind;
  recordType: string;
  description: string;
  titleLabel: string;
  subtitleLabel?: string;
  amountLabel?: string;
  dateLabel?: string;
  createLabel: string;
  emptyTitle: string;
  emptyText: string;
  fields: IndustryField[];
  statuses: IndustryStatus[];
  metrics: IndustryMetric[];
};

export type IndustryModuleSource = {
  slug: string;
  name: string;
  group: string;
  modules: string[];
};

export type IndustryModuleSummary = {
  key: string;
  label: string;
  kind: IndustryModuleKind;
  total: number;
  active: number;
  completed: number;
  upcoming: number;
  amountTotal: number;
};

const slugify = (value: string) =>
  value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const field = (key: string, label: string, type: IndustryFieldType = "text", extra: Partial<IndustryField> = {}): IndustryField => ({
  key, label, type, ...extra,
});

const option = (value: string, label = value.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase())) => ({ value, label });

const statuses = (...items: Array<[string, string, IndustryStatusTone]>): IndustryStatus[] =>
  items.map(([value, label, tone]) => ({ value, label, tone }));

const DEFAULT_STATUSES = statuses(
  ["draft", "Draft", "neutral"],
  ["active", "Active", "green"],
  ["archived", "Archived", "neutral"],
);

const ENQUIRY_STATUSES = statuses(
  ["new", "New", "blue"],
  ["contacted", "Contacted", "amber"],
  ["quoted", "Quoted", "purple"],
  ["won", "Won", "green"],
  ["lost", "Lost", "red"],
);

const PROJECT_STATUSES = statuses(
  ["enquiry", "Enquiry", "blue"],
  ["design", "Design", "purple"],
  ["quotation", "Quotation", "amber"],
  ["approved", "Approved", "green"],
  ["in_progress", "In progress", "blue"],
  ["on_hold", "On hold", "amber"],
  ["completed", "Completed", "green"],
  ["cancelled", "Cancelled", "red"],
);

const JOB_STATUSES = statuses(
  ["new", "New", "blue"],
  ["diagnosing", "Diagnosing", "purple"],
  ["awaiting_parts", "Awaiting parts", "amber"],
  ["in_progress", "In progress", "blue"],
  ["ready", "Ready", "green"],
  ["completed", "Completed", "green"],
  ["cancelled", "Cancelled", "red"],
);

const FULFILMENT_STATUSES = statuses(
  ["new", "New", "blue"],
  ["confirmed", "Confirmed", "purple"],
  ["in_progress", "In progress", "amber"],
  ["ready", "Ready", "green"],
  ["out_for_delivery", "Out for delivery", "blue"],
  ["completed", "Completed", "green"],
  ["cancelled", "Cancelled", "red"],
);

const CONTENT_STATUSES = statuses(
  ["draft", "Draft", "neutral"],
  ["published", "Published", "green"],
  ["archived", "Archived", "neutral"],
);

type ModuleSeed = Omit<IndustryModuleDefinition, "key" | "recordType"> & { recordType?: string };

const library: Record<string, ModuleSeed> = {
  "property-listings": {
    label: "Property listings", kind: "records", recordType: "property",
    description: "Publish sale, rental and short-let listings with the details buyers actually ask for.",
    titleLabel: "Property title", subtitleLabel: "Location", amountLabel: "Asking price", dateLabel: "Available from",
    createLabel: "Add property", emptyTitle: "No properties yet", emptyText: "Add your first listing to start capturing viewings and enquiries.",
    fields: [
      field("listingType", "Listing type", "select", { required: true, options: [option("sale"), option("rent"), option("shortlet")] }),
      field("propertyType", "Property type", "select", { options: [option("apartment"), option("duplex"), option("bungalow"), option("land"), option("commercial"), option("terrace")] }),
      field("address", "Address", "text", { required: true, placeholder: "Street, area" }),
      field("city", "City", "text"), field("state", "State", "text"),
      field("bedrooms", "Bedrooms", "number", { min: 0, max: 50 }), field("bathrooms", "Bathrooms", "number", { min: 0, max: 50 }),
      field("sizeSqm", "Size (sqm)", "number", { min: 0 }), field("features", "Features", "textarea", { placeholder: "Parking, borehole, security, fitted kitchen" }),
      field("agentName", "Agent", "text"), field("description", "Description", "textarea"),
      field("imageUrl", "Cover image URL", "url"),
    ],
    statuses: statuses(["draft", "Draft", "neutral"], ["available", "Available", "green"], ["under_offer", "Under offer", "amber"], ["sold", "Sold", "purple"], ["rented", "Rented", "purple"], ["archived", "Archived", "neutral"]),
    metrics: [{ label: "Listings", aggregation: "count" }, { label: "Available", aggregation: "active" }, { label: "Portfolio value", aggregation: "sum" }],
  },
  viewings: {
    label: "Viewings", kind: "records", recordType: "viewing",
    description: "Track viewing requests, scheduled appointments and outcomes for every property.",
    titleLabel: "Client name", subtitleLabel: "Property", amountLabel: "Fee", dateLabel: "Viewing date",
    createLabel: "Schedule viewing", emptyTitle: "No viewings scheduled", emptyText: "Schedule a viewing from a listing enquiry to keep the pipeline moving.",
    fields: [
      field("phone", "Phone", "phone", { required: true }), field("email", "Email", "email"),
      field("property", "Property", "text", { required: true }), field("agent", "Agent", "text"),
      field("notes", "Notes", "textarea"),
    ],
    statuses: statuses(["requested", "Requested", "blue"], ["scheduled", "Scheduled", "purple"], ["completed", "Completed", "green"], ["cancelled", "Cancelled", "red"], ["no_show", "No-show", "amber"]),
    metrics: [{ label: "Viewings", aggregation: "count" }, { label: "Upcoming", aggregation: "upcoming" }, { label: "Completed", aggregation: "completed" }],
  },
  projects: {
    label: "Projects", kind: "records", recordType: "project",
    description: "Run client projects from enquiry and quotation through delivery and completion.",
    titleLabel: "Project name", subtitleLabel: "Client", amountLabel: "Budget", dateLabel: "Target completion",
    createLabel: "Create project", emptyTitle: "No projects yet", emptyText: "Create a project to track scope, budget, milestones and client communication.",
    fields: [
      field("clientName", "Client name", "text", { required: true }), field("phone", "Phone", "phone"), field("email", "Email", "email"),
      field("projectType", "Project type", "text"), field("stage", "Stage", "select", { options: PROJECT_STATUSES.map(item => option(item.value, item.label)) }),
      field("progress", "Progress (%)", "number", { min: 0, max: 100 }),
      field("startDate", "Start date", "date"), field("milestones", "Milestones", "textarea", { placeholder: "One milestone per line" }),
      field("description", "Scope and notes", "textarea"),
    ],
    statuses: PROJECT_STATUSES,
    metrics: [{ label: "Projects", aggregation: "count" }, { label: "Active", aggregation: "active" }, { label: "Pipeline value", aggregation: "sum" }],
  },
  rooms: {
    label: "Rooms", kind: "records", recordType: "room",
    description: "Manage room types, nightly rates, capacity and housekeeping status.",
    titleLabel: "Room name", subtitleLabel: "Room type", amountLabel: "Nightly rate", dateLabel: "Available from",
    createLabel: "Add room", emptyTitle: "No rooms yet", emptyText: "Add rooms so you can take reservations and see availability at a glance.",
    fields: [
      field("roomType", "Room type", "select", { required: true, options: [option("standard"), option("deluxe"), option("suite"), option("executive"), option("family")] }),
      field("capacity", "Sleeps", "number", { min: 1, max: 20 }), field("bedType", "Bed type", "text"),
      field("amenities", "Amenities", "textarea", { placeholder: "Air conditioning, Wi-Fi, breakfast" }), field("description", "Description", "textarea"),
    ],
    statuses: statuses(["available", "Available", "green"], ["occupied", "Occupied", "blue"], ["cleaning", "Cleaning", "amber"], ["maintenance", "Maintenance", "red"], ["inactive", "Inactive", "neutral"]),
    metrics: [{ label: "Rooms", aggregation: "count" }, { label: "Available", aggregation: "active" }, { label: "Nightly value", aggregation: "sum" }],
  },
  reservations: {
    label: "Reservations", kind: "records", recordType: "reservation",
    description: "Take reservations, record guests and manage check-in, check-out and cancellations.",
    titleLabel: "Guest name", subtitleLabel: "Room", amountLabel: "Total", dateLabel: "Check-in",
    createLabel: "New reservation", emptyTitle: "No reservations yet", emptyText: "Create a reservation to hold a room and capture guest details.",
    fields: [
      field("phone", "Phone", "phone", { required: true }), field("email", "Email", "email"),
      field("room", "Room", "text", { required: true }), field("guests", "Guests", "number", { min: 1, max: 50 }),
      field("checkOut", "Check-out", "date", { required: true }), field("notes", "Guest notes", "textarea"),
    ],
    statuses: statuses(["pending", "Pending", "amber"], ["confirmed", "Confirmed", "blue"], ["checked_in", "Checked in", "purple"], ["checked_out", "Checked out", "green"], ["cancelled", "Cancelled", "red"], ["no_show", "No-show", "red"]),
    metrics: [{ label: "Reservations", aggregation: "count" }, { label: "Upcoming", aggregation: "upcoming" }, { label: "Reservation value", aggregation: "sum" }],
  },
  fleet: {
    label: "Fleet", kind: "records", recordType: "vehicle",
    description: "Keep every vehicle, rate and availability status in one operational view.",
    titleLabel: "Vehicle", subtitleLabel: "Plate number", amountLabel: "Daily rate", dateLabel: "Available from",
    createLabel: "Add vehicle", emptyTitle: "No vehicles yet", emptyText: "Add your vehicles to take reservations and avoid double-booking.",
    fields: [
      field("plateNumber", "Plate number", "text", { required: true }), field("model", "Model", "text"), field("year", "Year", "number", { min: 1980, max: 2100 }),
      field("transmission", "Transmission", "select", { options: [option("automatic"), option("manual")] }),
      field("seats", "Seats", "number", { min: 1, max: 60 }), field("chauffeur", "Chauffeur available", "boolean"),
      field("description", "Notes", "textarea"),
    ],
    statuses: statuses(["available", "Available", "green"], ["reserved", "Reserved", "blue"], ["rented", "Rented", "purple"], ["maintenance", "Maintenance", "red"], ["retired", "Retired", "neutral"]),
    metrics: [{ label: "Vehicles", aggregation: "count" }, { label: "Available", aggregation: "active" }, { label: "Daily fleet value", aggregation: "sum" }],
  },
  courses: {
    label: "Courses", kind: "records", recordType: "course",
    description: "Publish courses and programmes with fees, capacity and enrolment status.",
    titleLabel: "Course title", subtitleLabel: "Level", amountLabel: "Course fee", dateLabel: "Starts",
    createLabel: "Create course", emptyTitle: "No courses yet", emptyText: "Add a course so students can enrol and you can manage class capacity.",
    fields: [
      field("level", "Level", "select", { options: [option("beginner"), option("intermediate"), option("advanced")] }),
      field("duration", "Duration", "text", { placeholder: "6 weeks" }), field("capacity", "Capacity", "number", { min: 1, max: 10000 }),
      field("instructor", "Instructor", "text"), field("schedule", "Schedule", "text", { placeholder: "Saturdays, 10:00" }),
      field("description", "Description", "textarea"),
    ],
    statuses: statuses(["draft", "Draft", "neutral"], ["open", "Open for enrolment", "green"], ["full", "Full", "amber"], ["in_progress", "In progress", "blue"], ["completed", "Completed", "purple"], ["archived", "Archived", "neutral"]),
    metrics: [{ label: "Courses", aggregation: "count" }, { label: "Open", aggregation: "active" }, { label: "Course value", aggregation: "sum" }],
  },
  enrolments: {
    label: "Enrolments", kind: "records", recordType: "enrolment",
    description: "Register students, record payments and keep class lists accurate.",
    titleLabel: "Student name", subtitleLabel: "Course", amountLabel: "Amount paid", dateLabel: "Enrolled",
    createLabel: "Enrol student", emptyTitle: "No enrolments yet", emptyText: "Enrol a student to start building the class list and payment record.",
    fields: [
      field("phone", "Phone", "phone", { required: true }), field("email", "Email", "email"),
      field("course", "Course", "text", { required: true }), field("guardian", "Parent or guardian", "text"),
      field("notes", "Notes", "textarea"),
    ],
    statuses: statuses(["pending", "Pending", "amber"], ["confirmed", "Confirmed", "blue"], ["paid", "Paid", "green"], ["completed", "Completed", "purple"], ["cancelled", "Cancelled", "red"]),
    metrics: [{ label: "Enrolments", aggregation: "count" }, { label: "Active", aggregation: "active" }, { label: "Fees collected", aggregation: "sum" }],
  },
  "job-cards": {
    label: "Job cards", kind: "records", recordType: "job",
    description: "Log repair and maintenance jobs, assign technicians and track progress to completion.",
    titleLabel: "Job title", subtitleLabel: "Customer", amountLabel: "Quoted amount", dateLabel: "Scheduled",
    createLabel: "Create job card", emptyTitle: "No jobs yet", emptyText: "Create a job card when a customer drops off an item or books a repair.",
    fields: [
      field("customerName", "Customer name", "text", { required: true }), field("phone", "Phone", "phone", { required: true }),
      field("asset", "Item or asset", "text", { placeholder: "Vehicle, appliance, device" }), field("issue", "Reported issue", "textarea", { required: true }),
      field("technician", "Technician", "text"), field("priority", "Priority", "select", { options: [option("low"), option("normal"), option("high"), option("urgent")] }),
      field("notes", "Internal notes", "textarea"),
    ],
    statuses: JOB_STATUSES,
    metrics: [{ label: "Jobs", aggregation: "count" }, { label: "Active", aggregation: "active" }, { label: "Quoted value", aggregation: "sum" }],
  },
  "laundry-orders": {
    label: "Laundry orders", kind: "records", recordType: "laundry_order",
    description: "Track pickups, cleaning stages, delivery and customer balances.",
    titleLabel: "Customer name", subtitleLabel: "Items", amountLabel: "Order total", dateLabel: "Pickup date",
    createLabel: "New laundry order", emptyTitle: "No laundry orders", emptyText: "Record a pickup to start tracking cleaning and delivery.",
    fields: [
      field("phone", "Phone", "phone", { required: true }), field("items", "Items", "textarea", { required: true, placeholder: "12 shirts, 3 trousers" }),
      field("pickupAddress", "Pickup address", "text"), field("deliveryDate", "Delivery date", "date"),
      field("notes", "Special instructions", "textarea"),
    ],
    statuses: FULFILMENT_STATUSES,
    metrics: [{ label: "Orders", aggregation: "count" }, { label: "In progress", aggregation: "active" }, { label: "Order value", aggregation: "sum" }],
  },
  "maintenance-requests": {
    label: "Maintenance requests", kind: "records", recordType: "maintenance",
    description: "Capture tenant issues, assign a priority and track resolution.",
    titleLabel: "Request", subtitleLabel: "Property", amountLabel: "Estimated cost", dateLabel: "Reported",
    createLabel: "Log request", emptyTitle: "No maintenance requests", emptyText: "Log a tenant issue to assign it and track the fix.",
    fields: [
      field("tenantName", "Tenant", "text"), field("phone", "Phone", "phone"), field("property", "Property", "text", { required: true }),
      field("issue", "Issue", "textarea", { required: true }), field("priority", "Priority", "select", { options: [option("low"), option("normal"), option("high"), option("urgent")] }),
      field("assignee", "Assigned to", "text"),
    ],
    statuses: statuses(["new", "New", "blue"], ["assigned", "Assigned", "purple"], ["in_progress", "In progress", "amber"], ["resolved", "Resolved", "green"], ["closed", "Closed", "neutral"]),
    metrics: [{ label: "Requests", aggregation: "count" }, { label: "Open", aggregation: "active" }, { label: "Estimated cost", aggregation: "sum" }],
  },
  tenants: {
    label: "Tenants", kind: "records", recordType: "tenant",
    description: "Keep tenant contact details, lease dates and rent status together.",
    titleLabel: "Tenant name", subtitleLabel: "Property", amountLabel: "Monthly rent", dateLabel: "Lease start",
    createLabel: "Add tenant", emptyTitle: "No tenants yet", emptyText: "Add a tenant to track their lease and rent.",
    fields: [
      field("phone", "Phone", "phone", { required: true }), field("email", "Email", "email"), field("property", "Property", "text", { required: true }),
      field("leaseEnd", "Lease end", "date"), field("notes", "Notes", "textarea"),
    ],
    statuses: statuses(["active", "Active", "green"], ["notice", "On notice", "amber"], ["ended", "Ended", "neutral"], ["overdue", "Rent overdue", "red"]),
    metrics: [{ label: "Tenants", aggregation: "count" }, { label: "Active", aggregation: "active" }, { label: "Monthly rent roll", aggregation: "sum" }],
  },
  shipments: {
    label: "Shipments", kind: "records", recordType: "shipment",
    description: "Track pickups, routes, couriers and delivery status.",
    titleLabel: "Shipment", subtitleLabel: "Destination", amountLabel: "Delivery fee", dateLabel: "Pickup date",
    createLabel: "Create shipment", emptyTitle: "No shipments", emptyText: "Create a shipment to track pickup and delivery.",
    fields: [
      field("trackingNumber", "Tracking number", "text"), field("customerName", "Customer", "text"), field("phone", "Phone", "phone"),
      field("origin", "Origin", "text"), field("destination", "Destination", "text", { required: true }), field("courier", "Courier", "text"),
      field("notes", "Notes", "textarea"),
    ],
    statuses: statuses(["booked", "Booked", "blue"], ["picked_up", "Picked up", "purple"], ["in_transit", "In transit", "amber"], ["delivered", "Delivered", "green"], ["failed", "Failed", "red"], ["cancelled", "Cancelled", "neutral"]),
    metrics: [{ label: "Shipments", aggregation: "count" }, { label: "In transit", aggregation: "active" }, { label: "Delivery value", aggregation: "sum" }],
  },
  donations: {
    label: "Donations", kind: "records", recordType: "donation",
    description: "Record pledges and gifts, thank donors and report campaign progress.",
    titleLabel: "Donor name", subtitleLabel: "Campaign", amountLabel: "Amount", dateLabel: "Received",
    createLabel: "Record donation", emptyTitle: "No donations yet", emptyText: "Record a gift to build your donor history and campaign totals.",
    fields: [
      field("email", "Email", "email"), field("phone", "Phone", "phone"), field("campaign", "Campaign", "text", { required: true }),
      field("method", "Method", "select", { options: [option("transfer"), option("card"), option("cash"), option("cheque")] }),
      field("anonymous", "Anonymous", "boolean"), field("notes", "Notes", "textarea"),
    ],
    statuses: statuses(["pledged", "Pledged", "amber"], ["received", "Received", "green"], ["thanked", "Thanked", "purple"], ["cancelled", "Cancelled", "red"]),
    metrics: [{ label: "Donations", aggregation: "count" }, { label: "Received", aggregation: "completed" }, { label: "Total raised", aggregation: "sum" }],
  },
  packages: {
    label: "Packages", kind: "services", recordType: "package",
    description: "Sell packaged services with clear inclusions, duration and pricing.",
    titleLabel: "Package name", subtitleLabel: "Includes", amountLabel: "Price",
    createLabel: "Add package", emptyTitle: "No packages yet", emptyText: "Add a package to present a clear service offer.",
    fields: [
      field("includes", "What is included", "textarea", { required: true }), field("duration", "Duration", "text"), field("notes", "Notes", "textarea"),
    ],
    statuses: CONTENT_STATUSES,
    metrics: [{ label: "Packages", aggregation: "count" }, { label: "Active", aggregation: "active" }, { label: "Package value", aggregation: "sum" }],
  },
  appointments: {
    label: "Appointments", kind: "appointments", recordType: "appointment",
    description: "Schedule appointments, avoid double bookings and keep every customer's time protected.",
    titleLabel: "Customer", subtitleLabel: "Service", createLabel: "New appointment",
    emptyTitle: "No appointments yet", emptyText: "Create an appointment or let customers book through your website.",
    fields: [],
    statuses: statuses(["requested", "Requested", "blue"], ["confirmed", "Confirmed", "green"], ["completed", "Completed", "purple"], ["cancelled", "Cancelled", "red"], ["no_show", "No-show", "amber"]),
    metrics: [{ label: "Appointments", aggregation: "count" }, { label: "Upcoming", aggregation: "upcoming" }, { label: "Completed", aggregation: "completed" }],
  },
  "service-menu": {
    label: "Service menu", kind: "services", recordType: "service",
    description: "Present every service, duration and price as a clear menu customers can book.",
    titleLabel: "Service", subtitleLabel: "Category", amountLabel: "Price",
    createLabel: "Add service", emptyTitle: "No services yet", emptyText: "Add a service so customers know what they can book.",
    fields: [], statuses: CONTENT_STATUSES,
    metrics: [{ label: "Services", aggregation: "count" }, { label: "Active", aggregation: "active" }, { label: "Menu value", aggregation: "sum" }],
  },
  portfolio: {
    label: "Portfolio", kind: "content", recordType: "portfolio_item",
    description: "Curate finished work with images, categories and client credits.",
    titleLabel: "Project title", subtitleLabel: "Category", dateLabel: "Published",
    createLabel: "Add portfolio item", emptyTitle: "No portfolio items", emptyText: "Add your best work to turn visitors into enquiries.",
    fields: [
      field("category", "Category", "text"), field("client", "Client", "text"), field("imageUrl", "Cover image URL", "url"),
      field("description", "Description", "textarea"),
    ],
    statuses: CONTENT_STATUSES,
    metrics: [{ label: "Items", aggregation: "count" }, { label: "Published", aggregation: "active" }],
  },
  gallery: {
    label: "Gallery", kind: "content", recordType: "gallery_item",
    description: "Organise images into a gallery customers can browse.",
    titleLabel: "Image title", subtitleLabel: "Album", dateLabel: "Published",
    createLabel: "Add image", emptyTitle: "No images yet", emptyText: "Add images to build the gallery.",
    fields: [
      field("album", "Album", "text"), field("imageUrl", "Image URL", "url", { required: true }), field("caption", "Caption", "text"),
    ],
    statuses: CONTENT_STATUSES,
    metrics: [{ label: "Images", aggregation: "count" }, { label: "Published", aggregation: "active" }],
  },
  "client-galleries": {
    label: "Client galleries", kind: "content", recordType: "client_gallery",
    description: "Share private client galleries with clear delivery status.",
    titleLabel: "Gallery name", subtitleLabel: "Client", dateLabel: "Delivered",
    createLabel: "Create client gallery", emptyTitle: "No client galleries", emptyText: "Create a gallery to deliver images to a client.",
    fields: [
      field("clientName", "Client", "text", { required: true }), field("email", "Email", "email"), field("galleryUrl", "Gallery URL", "url"),
      field("notes", "Notes", "textarea"),
    ],
    statuses: statuses(["preparing", "Preparing", "amber"], ["delivered", "Delivered", "green"], ["archived", "Archived", "neutral"]),
    metrics: [{ label: "Galleries", aggregation: "count" }, { label: "Delivered", aggregation: "completed" }],
  },
  "artist-profiles": {
    label: "Artist profiles", kind: "content", recordType: "artist",
    description: "Present artists, their practice and available works.",
    titleLabel: "Artist name", subtitleLabel: "Medium", dateLabel: "Joined",
    createLabel: "Add artist", emptyTitle: "No artist profiles", emptyText: "Add an artist profile to credit their work.",
    fields: [field("medium", "Medium", "text"), field("bio", "Biography", "textarea"), field("imageUrl", "Portrait URL", "url")],
    statuses: CONTENT_STATUSES,
    metrics: [{ label: "Artists", aggregation: "count" }, { label: "Published", aggregation: "active" }],
  },
  "practitioner-profiles": {
    label: "Practitioner profiles", kind: "content", recordType: "practitioner",
    description: "Introduce practitioners, specialities and availability.",
    titleLabel: "Practitioner name", subtitleLabel: "Speciality", dateLabel: "Available from",
    createLabel: "Add practitioner", emptyTitle: "No practitioner profiles", emptyText: "Add a practitioner so patients know who they will see.",
    fields: [field("speciality", "Speciality", "text"), field("qualifications", "Qualifications", "text"), field("bio", "Biography", "textarea"), field("imageUrl", "Photo URL", "url")],
    statuses: statuses(["active", "Active", "green"], ["on_leave", "On leave", "amber"], ["inactive", "Inactive", "neutral"]),
    metrics: [{ label: "Practitioners", aggregation: "count" }, { label: "Active", aggregation: "active" }],
  },
  resources: {
    label: "Resources", kind: "content", recordType: "resource",
    description: "Publish guides, downloads and learning materials.",
    titleLabel: "Resource title", subtitleLabel: "Type", dateLabel: "Published",
    createLabel: "Add resource", emptyTitle: "No resources yet", emptyText: "Add a resource for students or clients.",
    fields: [field("resourceType", "Type", "select", { options: [option("guide"), option("download"), option("video"), option("link")] }), field("url", "Link", "url"), field("description", "Description", "textarea")],
    statuses: CONTENT_STATUSES,
    metrics: [{ label: "Resources", aggregation: "count" }, { label: "Published", aggregation: "active" }],
  },
  "price-lists": {
    label: "Price lists", kind: "records", recordType: "price_list",
    description: "Keep wholesale price tiers and minimum quantities in one place.",
    titleLabel: "Price list name", subtitleLabel: "Customer tier", amountLabel: "Minimum order", dateLabel: "Valid from",
    createLabel: "Add price list", emptyTitle: "No price lists", emptyText: "Add a price list to quote bulk buyers consistently.",
    fields: [field("tier", "Tier", "text"), field("items", "Items and prices", "textarea", { placeholder: "Item — quantity — price" }), field("notes", "Terms", "textarea")],
    statuses: CONTENT_STATUSES,
    metrics: [{ label: "Price lists", aggregation: "count" }, { label: "Active", aggregation: "active" }],
  },
  "bulk-catalogue": {
    label: "Bulk catalogue", kind: "catalogue", recordType: "product",
    description: "Manage the products and pack sizes available for bulk supply.",
    titleLabel: "Product", subtitleLabel: "Pack size", amountLabel: "Bulk price", createLabel: "Add product",
    emptyTitle: "No bulk products", emptyText: "Add products to quote wholesale buyers.",
    fields: [], statuses: DEFAULT_STATUSES, metrics: [{ label: "Products", aggregation: "count" }, { label: "Active", aggregation: "active" }],
  },
  "service-areas": {
    label: "Service areas", kind: "records", recordType: "service_area",
    description: "Define where you deliver, the fee for each area and the expected timing.",
    titleLabel: "Area name", subtitleLabel: "City", amountLabel: "Delivery fee", dateLabel: "Active from",
    createLabel: "Add service area", emptyTitle: "No service areas yet", emptyText: "Add the areas you cover so delivery and booking expectations are clear.",
    fields: [field("city", "City", "text"), field("state", "State", "text"), field("eta", "Estimated time", "text", { placeholder: "Same day, 2–3 days" }), field("notes", "Notes", "textarea")],
    statuses: statuses(["active", "Active", "green"], ["paused", "Paused", "amber"], ["archived", "Archived", "neutral"]),
    metrics: [{ label: "Areas", aggregation: "count" }, { label: "Active", aggregation: "active" }, { label: "Delivery value", aggregation: "sum" }],
  },
  "staff-availability": {
    label: "Staff availability", kind: "staff", recordType: "staff",
    description: "Manage the people who deliver your services and whether they are available.",
    titleLabel: "Staff name", subtitleLabel: "Role", createLabel: "Add staff",
    emptyTitle: "No staff yet", emptyText: "Add staff so you can assign appointments and manage availability.",
    fields: [], statuses: statuses(["active", "Active", "green"], ["on_leave", "On leave", "amber"], ["inactive", "Inactive", "neutral"]),
    metrics: [{ label: "Staff", aggregation: "count" }, { label: "Active", aggregation: "active" }],
  },
  inventory: {
    label: "Inventory", kind: "inventory", recordType: "stock",
    description: "See stock levels, spot low stock and record adjustments with a full movement history.",
    titleLabel: "Product", subtitleLabel: "SKU", amountLabel: "Stock value", dateLabel: "Updated",
    createLabel: "Adjust stock", emptyTitle: "No stock records", emptyText: "Add products first, then track stock here.",
    fields: [], statuses: statuses(["in_stock", "In stock", "green"], ["low_stock", "Low stock", "amber"], ["out_of_stock", "Out of stock", "red"]),
    metrics: [{ label: "Products", aggregation: "count" }, { label: "Low stock", aggregation: "active" }, { label: "Stock value", aggregation: "sum" }],
  },
  "size-guide": {
    label: "Size guide", kind: "content", recordType: "size_guide",
    description: "Publish the sizing information customers need before they buy.",
    titleLabel: "Guide title", subtitleLabel: "Audience", dateLabel: "Published",
    createLabel: "Add size guide", emptyTitle: "No size guides yet", emptyText: "Add a size guide so customers can buy with confidence.",
    fields: [field("category", "Category", "text"), field("measurements", "Measurements", "textarea", { placeholder: "Size — chest, waist, length" }), field("imageUrl", "Chart image URL", "url")],
    statuses: CONTENT_STATUSES,
    metrics: [{ label: "Guides", aggregation: "count" }, { label: "Published", aggregation: "active" }],
  },
  "job-listings": {
    label: "Job listings", kind: "records", recordType: "job_listing",
    description: "Publish open roles and track the hiring pipeline.",
    titleLabel: "Role", subtitleLabel: "Location", amountLabel: "Salary range", dateLabel: "Closing date",
    createLabel: "Post a role", emptyTitle: "No open roles", emptyText: "Post a role to start receiving candidates.",
    fields: [field("employmentType", "Employment type", "select", { options: [option("full_time"), option("part_time"), option("contract"), option("internship")] }), field("location", "Location", "text"), field("description", "Description", "textarea")],
    statuses: statuses(["draft", "Draft", "neutral"], ["open", "Open", "green"], ["paused", "Paused", "amber"], ["closed", "Closed", "neutral"]),
    metrics: [{ label: "Roles", aggregation: "count" }, { label: "Open", aggregation: "active" }],
  },
  orders: {
    label: "Orders", kind: "orders", recordType: "order",
    description: "See incoming orders, move them through fulfilment and keep the kitchen or dispatch team aligned.",
    titleLabel: "Order", subtitleLabel: "Customer", amountLabel: "Order total", dateLabel: "Received",
    createLabel: "Create order", emptyTitle: "No orders yet", emptyText: "Orders from your storefront, WhatsApp or dashboard will appear here.",
    fields: [], statuses: statuses(["pending", "Pending", "amber"], ["confirmed", "Confirmed", "blue"], ["processing", "Preparing", "purple"], ["shipped", "Ready or dispatched", "blue"], ["delivered", "Completed", "green"], ["cancelled", "Cancelled", "red"]),
    metrics: [{ label: "Orders", aggregation: "count" }, { label: "In progress", aggregation: "active" }, { label: "Order value", aggregation: "sum" }],
  },
  enquiries: {
    label: "Enquiries", kind: "enquiries", recordType: "enquiry",
    description: "Capture enquiries with contact details and follow-up status.",
    titleLabel: "Contact name", subtitleLabel: "Subject", amountLabel: "Budget", dateLabel: "Received",
    createLabel: "Log enquiry", emptyTitle: "No enquiries yet", emptyText: "Enquiries from your website will appear here, and you can log walk-ins too.",
    fields: [
      field("email", "Email", "email"), field("phone", "Phone", "phone", { required: true }), field("subject", "Subject", "text", { required: true }),
      field("message", "Message", "textarea"), field("source", "Source", "select", { options: [option("website"), option("whatsapp"), option("instagram"), option("walk_in"), option("referral"), option("phone")] }),
      field("assignedTo", "Assigned to", "text"),
    ],
    statuses: ENQUIRY_STATUSES,
    metrics: [{ label: "Enquiries", aggregation: "count" }, { label: "Open", aggregation: "active" }, { label: "Pipeline value", aggregation: "sum" }],
  },
  "quote-requests": {
    label: "Quote requests", kind: "enquiries", recordType: "quote_request",
    description: "Turn quote requests into priced proposals and won work.",
    titleLabel: "Customer", subtitleLabel: "Scope", amountLabel: "Quote value", dateLabel: "Requested",
    createLabel: "New quote request", emptyTitle: "No quote requests", emptyText: "Log a request to prepare and track a quote.",
    fields: [
      field("phone", "Phone", "phone", { required: true }), field("email", "Email", "email"), field("scope", "Scope", "textarea", { required: true }),
      field("siteAddress", "Site or delivery address", "text"), field("notes", "Notes", "textarea"),
    ],
    statuses: ENQUIRY_STATUSES,
    metrics: [{ label: "Requests", aggregation: "count" }, { label: "Open", aggregation: "active" }, { label: "Quoted value", aggregation: "sum" }],
  },
  quotations: {
    label: "Quotations", kind: "records", recordType: "quotation",
    description: "Prepare, send and track client quotations through approval.",
    titleLabel: "Quote title", subtitleLabel: "Client", amountLabel: "Quote total", dateLabel: "Valid until",
    createLabel: "Create quotation", emptyTitle: "No quotations", emptyText: "Create a quotation to price a job or project.",
    fields: [
      field("clientName", "Client", "text", { required: true }), field("phone", "Phone", "phone"), field("email", "Email", "email"),
      field("lineItems", "Line items", "textarea", { placeholder: "Item — quantity — unit price" }), field("terms", "Terms", "textarea"),
    ],
    statuses: statuses(["draft", "Draft", "neutral"], ["sent", "Sent", "blue"], ["accepted", "Accepted", "green"], ["declined", "Declined", "red"], ["expired", "Expired", "neutral"]),
    metrics: [{ label: "Quotations", aggregation: "count" }, { label: "Awaiting response", aggregation: "active" }, { label: "Quoted value", aggregation: "sum" }],
  },
  "service-requests": {
    label: "Service requests", kind: "records", recordType: "service_request",
    description: "Capture service requests and route them to the right person.",
    titleLabel: "Request", subtitleLabel: "Customer", amountLabel: "Estimated value", dateLabel: "Requested",
    createLabel: "Log request", emptyTitle: "No service requests", emptyText: "Log a request to start the service workflow.",
    fields: [field("customerName", "Customer", "text", { required: true }), field("phone", "Phone", "phone"), field("details", "Details", "textarea"), field("assignee", "Assigned to", "text")],
    statuses: statuses(["new", "New", "blue"], ["scheduled", "Scheduled", "purple"], ["in_progress", "In progress", "amber"], ["completed", "Completed", "green"], ["cancelled", "Cancelled", "red"]),
    metrics: [{ label: "Requests", aggregation: "count" }, { label: "Open", aggregation: "active" }, { label: "Value", aggregation: "sum" }],
  },
};

const KIND_RULES: Array<{ pattern: RegExp; kind: IndustryModuleKind }> = [
  { pattern: /portfolio|gallery|lookbook|exhibition|artist profile|practitioner profile|resources|impact stor|community update|brand story|size guide|specification|warranty|compatibility/i, kind: "content" },
  { pattern: /inventory|stock/i, kind: "inventory" },
  { pattern: /product|catalogue|collection|inventory|variant|size guide|menu|accessor|specification|warranty|compatib|lookbook|bulk catalogue|wholesale pricing|product lot|product line|vehicle listing|venue listing|artwork catalogue|curated collection|digital download|software|listing/i, kind: "catalogue" },
  { pattern: /appointment|booking|reservation|viewing|consultation|schedule|class|enrolment|calendar|pickup scheduling|pre-order|pickup request/i, kind: "appointments" },
  { pattern: /^orders$/i, kind: "orders" },
  { pattern: /service|package|programme|membership|treatment|routine|practice area|coverage line|capabilit|pricing|consultations/i, kind: "services" },
  { pattern: /enquir|quote|request|lead|admission|candidate|employer|bulk order|wholesale order|custom order|trade enquiry|service enquiry|installation quote|emergency enquiry|prescription enquiry|job listing/i, kind: "enquiries" },
];

function fallbackModule(label: string): ModuleSeed {
  const kind = KIND_RULES.find(rule => rule.pattern.test(label))?.kind ?? "records";
  return {
    label, kind, recordType: slugify(label) || "record",
    description: `Manage ${label.toLowerCase()} for this business.`,
    titleLabel: `${label} title`, subtitleLabel: "Reference", amountLabel: "Amount", dateLabel: "Date",
    createLabel: `Add ${label.toLowerCase().replace(/s$/, "")}`,
    emptyTitle: `No ${label.toLowerCase()} yet`,
    emptyText: `Add your first ${label.toLowerCase().replace(/s$/, "")} to get started.`,
    fields: [
      field("reference", "Reference", "text"), field("details", "Details", "textarea"),
      field("assignedTo", "Assigned to", "text"),
    ],
    statuses: kind === "enquiries" ? ENQUIRY_STATUSES : DEFAULT_STATUSES,
    metrics: [{ label: "Records", aggregation: "count" }, { label: "Active", aggregation: "active" }, { label: "Value", aggregation: "sum" }],
  };
}

const alias: Record<string, string> = {
  "product variants": "products",
  "variants": "products",
  "properties": "property-listings",
  "property listings": "property-listings",
  "vehicle listings": "property-listings",
  "venue listings": "property-listings",
  "listings": "property-listings",
  "portfolio": "portfolio",
  "portfolios": "portfolio",
  "project gallery": "portfolio",
  "lookbook": "portfolio",
  "client galleries": "client-galleries",
  "gallery": "gallery",
  "artist profiles": "artist-profiles",
  "practitioner profiles": "practitioner-profiles",
  "resources": "resources",
  "price lists": "price-lists",
  "wholesale pricing": "price-lists",
  "bulk catalogue": "bulk-catalogue",
  "inventory": "inventory",
  "stock": "inventory",
  "size guide": "size-guide",
  "service areas": "service-areas",
  "coverage areas": "service-areas",
  "delivery zones": "service-areas",
  "locations": "service-areas",
  "staff availability": "staff-availability",
  "staff profiles": "staff-availability",
  "trainer schedules": "staff-availability",
  "instructor schedules": "staff-availability",
  "practitioners": "staff-availability",
  "job listings": "job-listings",
  "orders": "orders",
  "enquiries": "enquiries",
  "client enquiries": "enquiries",
  "agent enquiries": "enquiries",
  "event enquiries": "enquiries",
  "project enquiries": "enquiries",
  "service enquiries": "enquiries",
  "trade enquiries": "enquiries",
  "emergency enquiries": "enquiries",
  "prescription enquiry": "enquiries",
  "candidate enquiries": "enquiries",
  "employer enquiries": "enquiries",
  "quote requests": "quote-requests",
  "quotes": "quote-requests",
  "quotations": "quotations",
  "custom orders": "quote-requests",
  "bulk orders": "quote-requests",
  "wholesale orders": "quote-requests",
  "installation quotes": "quote-requests",
  "bulk quotes": "quote-requests",
  "service requests": "service-requests",
  "maintenance requests": "maintenance-requests",
  "viewings": "viewings",
  "reservations": "reservations",
  "rooms": "rooms",
  "fleet": "fleet",
  "courses": "courses",
  "enrolments": "enrolments",
  "projects": "projects",
  "tenants": "tenants",
  "shipments": "shipments",
  "donations": "donations",
  "packages": "packages",
  "service menu": "service-menu",
  "service-menu": "service-menu",
  "service packages": "packages",
  "trip packages": "packages",
  "repairs": "job-cards",
  "device repairs": "job-cards",
  "job tracking": "job-cards",
  "laundry": "laundry-orders",
  "laundry pickup": "laundry-orders",
  "pickup scheduling": "laundry-orders",
  "order tracking": "laundry-orders",
  "team and staff": "staff-availability",
  "team & staff": "staff-availability",
  "team members": "staff-availability",
  "staff": "staff-availability",
};

export function normalizeModuleKey(label: string): string {
  return slugify(label);
}

const INDUSTRY_ALIASES: Record<string, Record<string, string>> = {
  restaurant: { reservations: "appointments", "team-and-staff": "staff-availability" },
};

export function resolveIndustryModule(label: string, industrySlug?: string): IndustryModuleDefinition {
  const key = normalizeModuleKey(label);
  const industryAlias = industrySlug ? INDUSTRY_ALIASES[industrySlug]?.[key] : undefined;
  const aliasKey = industryAlias ?? alias[key] ?? alias[label.trim().toLowerCase()];
  const canonicalKey = aliasKey ?? key;
  const seed = library[canonicalKey] ?? fallbackModule(label);
  return {
    ...seed,
    label: industryAlias ? label : seed.label,
    key: canonicalKey,
    recordType: seed.recordType || canonicalKey,
  };
}

export function resolveIndustryModules(industry: IndustryModuleSource): IndustryModuleDefinition[] {
  const seen = new Set<string>();
  const modules: IndustryModuleDefinition[] = [];
  for (const label of industry.modules) {
    const definition = resolveIndustryModule(label, industry.slug);
    if (seen.has(definition.key)) continue;
    seen.add(definition.key);
    modules.push(definition);
  }
  if (!modules.length) {
    const definition = resolveIndustryModule("Records");
    modules.push({ ...definition, label: "Records", kind: "records" });
  }
  return modules;
}

export function findIndustryModule(industry: IndustryModuleSource, moduleKey: string): IndustryModuleDefinition | null {
  return resolveIndustryModules(industry).find(module => module.key === moduleKey) ?? null;
}

export function industryModuleKinds(modules: IndustryModuleDefinition[]): Record<IndustryModuleKind, string[]> {
  return modules.reduce<Record<IndustryModuleKind, string[]>>((result, module) => {
    result[module.kind].push(module.key);
    return result;
  }, { catalogue: [], inventory: [], services: [], appointments: [], orders: [], staff: [], records: [], enquiries: [], content: [] });
}

export function isTerminalStatus(module: IndustryModuleDefinition, status: string): boolean {
  const index = module.statuses.findIndex(item => item.value === status);
  if (index < 0) return false;
  return index >= module.statuses.length - 2;
}
