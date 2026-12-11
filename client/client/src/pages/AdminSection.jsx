import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../components/firebaseAuth";

const sections = {
  dashboard: { title: "Dashboard overview", endpoint: "overview" },
  patients: { title: "Patient management", endpoint: "patients", key: "patients" },
  doctors: { title: "Doctor management", endpoint: "doctors", key: "doctors" },
  applications: {
    title: "Doctor applications",
    endpoint: "applications",
    key: "applications",
  },
  appointments: {
    title: "Appointment management",
    endpoint: "appointments",
    key: "appointments",
  },
  emergencies: {
    title: "Emergency directory",
    endpoint: "emergencies",
    key: "emergencies",
  },
  telemedicine: {
    title: "Telemedicine management",
    endpoint: "telemedicine",
    key: "meetings",
  },
  medicines: {
    title: "Medicine directory",
    endpoint: "medicines",
    key: "medicines",
  },
  abdm: { title: "ABDM integration status", endpoint: "abdm/status" },
  activity: {
    title: "Admin activity logs",
    endpoint: "activity",
    key: "activity",
  },
};

const emptyForms = {
  emergencies: {
    serviceName: "",
    phoneNumber: "",
    address: "",
    city: "",
    state: "",
    type: "Hospital",
  },
  telemedicine: {
    doctorName: "",
    doctorSpecialization: "",
    patientName: "",
    meetingLink: "",
    meetingDate: "",
    meetingTime: "",
    status: "Scheduled",
  },
  medicines: {
    name: "",
    genericName: "",
    form: "",
    strength: "",
    manufacturer: "",
    active: true,
  },
};

function dateLabel(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-IN");
}

function getTokenHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem("token")}` };
}

const actionIcons = {
  check: <path d="M5 13l4 4L19 7" />,
  x: (
    <>
      <path d="M18 6L6 18" />
      <path d="M6 6l12 12" />
    </>
  ),
  pencil: <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />,
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </>
  ),
  ban: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="M4.9 4.9l14.2 14.2" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.3-4.3" />
    </>
  ),
  refresh: (
    <>
      <path d="M23 4v6h-6" />
      <path d="M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
      <path d="M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </>
  ),
  chevronLeft: <path d="M15 18l-6-6 6-6" />,
  chevronRight: <path d="M9 18l6-6-6-6" />,
  arrowLeft: (
    <>
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </>
  ),
};

function ActionIcon({ name }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
    >
      {actionIcons[name]}
    </svg>
  );
}

function Button({
  children,
  onClick,
  color = "slate",
  disabled = false,
  type = "button",
  dense = false,
  icon,
}) {
  const variants = {
    slate: "btn-secondary",
    green: "btn-primary",
    red: "btn-danger",
    blue: "btn-secondary",
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`btn ${dense ? "btn-sm" : ""} ${variants[color]}`}
    >
      {icon && <ActionIcon name={icon} />}
      {children}
    </button>
  );
}

function statusTone(value) {
  const normalized = String(value).toLowerCase();
  if (
    ["verified", "approved", "confirmed", "completed", "active", "configured"].includes(
      normalized
    )
  ) {
    return "green";
  }
  if (["pending", "not verified"].includes(normalized)) return "amber";
  if (["rejected", "cancelled", "missing"].includes(normalized)) return "red";
  if (normalized === "scheduled") return "blue";
  return "gray";
}

function StatusBadge({ value }) {
  return (
    <span className={`badge badge-${statusTone(value)}`}>{value}</span>
  );
}

function AdminSection({ section = "dashboard" }) {
  const navigate = useNavigate();
  const config = sections[section] || sections.dashboard;
  const [data, setData] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const requestSequence = useRef(0);

  // Search as the admin types, but only 400ms after they pause, so the
  // list does not reload on every letter. The Search button still works.
  useEffect(() => {
    const timer = setTimeout(() => {
      const nextSearch = searchInput.trim();
      if (nextSearch !== search) {
        setPage(1);
        setSearch(nextSearch);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search) params.set("search", search);
    if (filter) {
      const filterName =
        section === "doctors"
          ? "verified"
          : section === "medicines"
            ? "active"
            : section === "emergencies"
              ? "type"
              : "status";
      params.set(filterName, filter);
    }
    return params.toString();
  }, [filter, page, search, section]);

  const loadData = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/admin/${config.endpoint}${
          config.key ? `?${query}` : ""
        }`,
        { headers: getTokenHeaders() }
      );
      // Ignore slow earlier responses so they cannot overwrite newer results.
      if (sequence !== requestSequence.current) return;
      setData(response.data);
      setPagination(response.data.pagination || null);
    } catch (requestError) {
      if (sequence !== requestSequence.current) return;
      console.error("Admin section request failed:", requestError);
      // Previous data stays on screen; the error banner explains the rest.
      setError(
        requestError.response?.data?.message ||
          "Could not load this section. Please try again."
      );
    } finally {
      if (sequence === requestSequence.current) {
        setLoading(false);
      }
    }
  }, [config.endpoint, config.key, query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const refresh = async () => {
    await loadData();
  };

  const performAction = async (path, method, body, successMessage) => {
    try {
      await axios({
        method,
        url: `${API_BASE_URL}/api/admin/${path}`,
        headers: getTokenHeaders(),
        data: body,
      });
      setError("");
      if (successMessage) window.alert(successMessage);
      await refresh();
    } catch (requestError) {
      console.error("Admin action failed:", requestError);
      setError(
        requestError.response?.data?.message ||
          "The requested change could not be completed."
      );
    }
  };

  const startCreate = () => {
    setEditingId("");
    setForm({ ...emptyForms[section] });
  };

  const startEdit = (record) => {
    setEditingId(record._id);
    if (section === "emergencies") {
      setForm({
        serviceName: record.serviceName || "",
        phoneNumber: record.phoneNumber || "",
        address: record.address || "",
        city: record.city || "",
        state: record.state || "",
        type: record.type || "Hospital",
      });
    } else if (section === "telemedicine") {
      setForm({
        doctorName: record.doctorName || "",
        doctorSpecialization: record.doctorSpecialization || "",
        patientName: record.patientName || "",
        meetingLink: record.meetingLink || "",
        meetingDate: record.meetingDate?.slice(0, 10) || "",
        meetingTime: record.meetingTime || "",
        status: record.status || "Scheduled",
      });
    } else {
      setForm({
        name: record.name || "",
        genericName: record.genericName || "",
        form: record.form || "",
        strength: record.strength || "",
        manufacturer: record.manufacturer || "",
        active: record.active !== false,
      });
    }
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    const endpoint = section;
    const method = editingId ? "put" : "post";
    const path = editingId ? `${endpoint}/${editingId}` : endpoint;
    const body =
      section === "telemedicine"
        ? { ...form, meetingDate: new Date(`${form.meetingDate}T00:00:00`) }
        : form;
    try {
      const response = await axios({
        method,
        url: `${API_BASE_URL}/api/admin/${path}`,
        headers: getTokenHeaders(),
        data: body,
      });
      setForm(null);
      setEditingId("");
      setError("");
      window.alert(response.data.message || "Changes saved.");
      await refresh();
    } catch (requestError) {
      console.error("Admin form submission failed:", requestError);
      setError(
        requestError.response?.data?.message ||
          "The form could not be saved."
      );
    } finally {
      setSaving(false);
    }
  };

  const records = data?.[config.key] || [];

  const renderOverview = () => {
    if (!data?.stats) return null;
    const cards = [
      ["Patients", data.stats.patients],
      ["Doctors", data.stats.doctors],
      ["Verified doctors", data.stats.verifiedDoctors],
      ["Pending applications", data.stats.pendingApplications],
      ["Appointments", data.stats.appointments],
      ["Emergency services", data.stats.emergencies],
      ["Telemedicine meetings", data.stats.telemedicine],
      ["Medicine catalogue", data.stats.catalogMedicines],
      ["Active prescriptions", data.stats.activePrescriptions],
    ];
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <article key={label} className="card">
            <p className="text-base font-medium text-gray-600">{label}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{value ?? 0}</p>
          </article>
        ))}
        <article className="card sm:col-span-2 xl:col-span-3">
          <h2 className="text-lg font-semibold text-gray-900">Appointment status</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {Object.entries(data.stats.appointmentStatuses || {}).map(
              ([status, count]) => (
                <span key={status} className="badge badge-gray">
                  {status}: <strong>{count}</strong>
                </span>
              )
            )}
          </div>
        </article>
      </div>
    );
  };

  const renderRows = () => {
    if (section === "patients") {
      return (
        <Table headers={["Name", "Email", "Auth provider", "Registered"]}>
          {records.map((item) => (
            <tr key={item._id}>
              <Cell>{item.name}</Cell>
              <Cell>{item.email}</Cell>
              <Cell>{item.authProvider}</Cell>
              <Cell>{dateLabel(item.createdAt)}</Cell>
            </tr>
          ))}
        </Table>
      );
    }
    if (section === "doctors") {
      return (
        <Table headers={["Doctor", "Specialization", "Hospital", "Status", "Actions"]}>
          {records.map((item) => (
            <tr key={item._id}>
              <Cell>
                <strong>{item.name}</strong>
                <div className="text-sm text-gray-600">{item.userId?.email}</div>
              </Cell>
              <Cell>{item.specialization}</Cell>
              <Cell>{item.hospital}</Cell>
              <Cell>
                <StatusBadge value={item.isVerified ? "Verified" : "Not verified"} />
              </Cell>
              <Cell>
                <div className="flex flex-wrap gap-2">
                  <Button
                    dense
                    icon={item.isVerified ? "x" : "check"}
                    color={item.isVerified ? "red" : "green"}
                    onClick={() =>
                      void performAction(
                        `doctors/${item._id}/verification`,
                        "patch",
                        { isVerified: !item.isVerified },
                        item.isVerified
                          ? "Doctor verification removed."
                          : "Doctor verified."
                      )
                    }
                  >
                    {item.isVerified ? "Unverify" : "Verify"}
                  </Button>
                  <Button
                    dense
                    icon="pencil"
                    color="blue"
                    onClick={() => navigate(`/edit-doctor/${item._id}`)}
                  >
                    Edit
                  </Button>
                  <Button
                    dense
                    icon="trash"
                    color="red"
                    onClick={() => {
                      if (window.confirm(`Delete doctor profile for ${item.name}?`)) {
                        void performAction(
                          `doctors/${item._id}`,
                          "delete",
                          undefined,
                          "Doctor profile deleted."
                        );
                      }
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </Cell>
            </tr>
          ))}
        </Table>
      );
    }
    if (section === "applications") {
      return (
        <Table headers={["Applicant", "Specialization", "Registration", "Status", "Action"]}>
          {records.map((item) => (
            <tr key={item._id}>
              <Cell>
                {item.name}
                <div className="text-sm text-gray-600">{item.userId?.email}</div>
              </Cell>
              <Cell>{item.specialization}</Cell>
              <Cell>{item.registrationNumber}</Cell>
              <Cell>
                <StatusBadge value={item.status} />
              </Cell>
              <Cell>
                {item.status === "pending" && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      dense
                      icon="check"
                      color="green"
                      onClick={() =>
                        void performAction(
                          `applications/${item._id}/approve`,
                          "post",
                          {},
                          "Doctor application approved."
                        )
                      }
                    >
                      Approve
                    </Button>
                    <Button
                      dense
                      icon="x"
                      color="red"
                      onClick={() =>
                        void performAction(
                          `applications/${item._id}/reject`,
                          "post",
                          {},
                          "Doctor application rejected."
                        )
                      }
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </Cell>
            </tr>
          ))}
        </Table>
      );
    }
    if (section === "appointments") {
      return (
        <Table headers={["Patient", "Doctor", "Hospital", "Date", "Time", "Status", "Action"]}>
          {records.map((item) => (
            <tr key={item._id}>
              <Cell>{item.patient?.name}</Cell>
              <Cell>{item.doctor?.name}</Cell>
              <Cell>{item.hospital}</Cell>
              <Cell>{dateLabel(item.date)}</Cell>
              <Cell>{item.time}</Cell>
              <Cell>
                <StatusBadge value={item.status} />
              </Cell>
              <Cell>
                {item.status !== "Cancelled" && (
                  <Button
                    dense
                    icon="ban"
                    color="red"
                    onClick={() =>
                      void performAction(
                        `appointments/${item._id}/cancel`,
                        "post",
                        {},
                        "Appointment cancelled."
                      )
                    }
                  >
                    Cancel
                  </Button>
                )}
              </Cell>
            </tr>
          ))}
        </Table>
      );
    }
    if (section === "emergencies") {
      return (
        <Table headers={["Service", "Type", "Phone", "City", "State", "Actions"]}>
          {records.map((item) => (
            <tr key={item._id}>
              <Cell>{item.serviceName}</Cell>
              <Cell>{item.type}</Cell>
              <Cell>{item.phoneNumber}</Cell>
              <Cell>{item.city}</Cell>
              <Cell>{item.state}</Cell>
              <Cell><RecordActions onEdit={() => startEdit(item)} onDelete={() => void confirmDelete(item)} /></Cell>
            </tr>
          ))}
        </Table>
      );
    }
    if (section === "telemedicine") {
      return (
        <Table headers={["Doctor", "Patient", "Date", "Time", "Status", "Actions"]}>
          {records.map((item) => (
            <tr key={item._id}>
              <Cell>{item.doctorName}<div className="text-sm text-gray-600">{item.doctorSpecialization}</div></Cell>
              <Cell>{item.patientName}</Cell>
              <Cell>{dateLabel(item.meetingDate)}</Cell>
              <Cell>{item.meetingTime}</Cell>
              <Cell>
                <StatusBadge value={item.status} />
              </Cell>
              <Cell><RecordActions onEdit={() => startEdit(item)} onDelete={() => void confirmDelete(item)} /></Cell>
            </tr>
          ))}
        </Table>
      );
    }
    if (section === "medicines") {
      return (
        <Table headers={["Name", "Generic name", "Form", "Strength", "Manufacturer", "Status", "Actions"]}>
          {records.map((item) => (
            <tr key={item._id}>
              <Cell>{item.name}</Cell>
              <Cell>{item.genericName || "—"}</Cell>
              <Cell>{item.form || "—"}</Cell>
              <Cell>{item.strength || "—"}</Cell>
              <Cell>{item.manufacturer || "—"}</Cell>
              <Cell>
                <StatusBadge value={item.active ? "Active" : "Inactive"} />
              </Cell>
              <Cell><RecordActions onEdit={() => startEdit(item)} onDelete={() => void confirmDelete(item)} /></Cell>
            </tr>
          ))}
        </Table>
      );
    }
    if (section === "activity") {
      return (
        <Table headers={["Time", "Administrator", "Action", "Resource", "Record", "Result"]}>
          {records.map((item) => (
            <tr key={item._id}>
              <Cell>{dateLabel(item.createdAt)}</Cell>
              <Cell>{item.actor?.name}<div className="text-sm text-gray-600">{item.actor?.email}</div></Cell>
              <Cell>{item.action}</Cell>
              <Cell>{item.resource}</Cell>
              <Cell>{item.resourceId || "—"}</Cell>
              <Cell>{item.statusCode}</Cell>
            </tr>
          ))}
        </Table>
      );
    }
    return null;
  };

  const confirmDelete = async (record) => {
    const label =
      record.serviceName || record.doctorName || record.name || "this record";
    if (!window.confirm(`Delete ${label}?`)) return;
    await performAction(
      `${section}/${record._id}`,
      "delete",
      undefined,
      "Record deleted."
    );
  };

  const renderAbdm = () => {
    if (!data?.status) return null;
    const status = data.status;
    const flags = [
      ["Environment", status.environment, null],
      ["Gateway credentials", status.gatewayConfigured ? "Configured" : "Missing", status.gatewayConfigured ? "green" : "red"],
      ["Callback URL", status.callbackConfigured ? "Configured" : "Missing", status.callbackConfigured ? "green" : "red"],
      ["HIP ID", status.hipConfigured ? "Configured" : "Missing", status.hipConfigured ? "green" : "red"],
      ["HIU ID", status.hiuConfigured ? "Configured" : "Missing", status.hiuConfigured ? "green" : "red"],
    ];
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {flags.map(([label, value, tone]) => (
            <article key={label} className="card">
              <p className="text-base text-gray-600">{label}</p>
              {tone ? (
                <p className="mt-2">
                  <span className={`badge badge-${tone}`}>{value}</span>
                </p>
              ) : (
                <p className="mt-2 font-semibold text-gray-900">{value}</p>
              )}
            </article>
          ))}
        </div>
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900">Persisted integration records</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {Object.entries(status.counts || {}).map(([label, count]) => (
              <span key={label} className="badge badge-gray">
                {label}: <strong>{count}</strong>
              </span>
            ))}
          </div>
          <p className="mt-4 text-sm text-gray-600">
            Credential values and patient record contents are intentionally not displayed.
          </p>
        </div>
      </div>
    );
  };

  const formFields = {
    emergencies: [
      ["serviceName", "Service name", "text", true],
      ["phoneNumber", "Phone number", "tel", true],
      ["address", "Address", "text", false],
      ["city", "City", "text", false],
      ["state", "State", "text", false],
      ["type", "Type", "select:Ambulance|Police|Fire Brigade|Blood Bank|Hospital|Other", true],
    ],
    telemedicine: [
      ["doctorName", "Doctor name", "text", true],
      ["doctorSpecialization", "Doctor specialization", "text", true],
      ["patientName", "Patient name", "text", true],
      ["meetingLink", "Meeting link", "url", true],
      ["meetingDate", "Meeting date", "date", true],
      ["meetingTime", "Meeting time", "text", true],
      ["status", "Status", "select:Scheduled|Completed|Cancelled", true],
    ],
    medicines: [
      ["name", "Medicine name", "text", true],
      ["genericName", "Generic name", "text", false],
      ["form", "Form", "text", false],
      ["strength", "Strength", "text", false],
      ["manufacturer", "Manufacturer", "text", false],
      ["active", "Active", "checkbox", false],
    ],
  };

  const renderForm = () => {
    if (!form) return null;
    return (
      <form onSubmit={submitForm} className="card mb-6 border-green-200">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">
          {editingId ? "Edit" : "Add"} {section === "emergencies" ? "emergency service" : section === "telemedicine" ? "telemedicine meeting" : "medicine"}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {formFields[section].map(([name, label, type, required]) => (
            <label key={name} className={`field-label ${name === "address" ? "sm:col-span-2" : ""}`}>
              {label}
              {type.startsWith("select:") ? (
                <select
                  required={required}
                  value={form[name]}
                  onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))}
                  className="input mt-1.5"
                >
                  {type.slice(7).split("|").map((option) => <option key={option}>{option}</option>)}
                </select>
              ) : type === "checkbox" ? (
                <input
                  type="checkbox"
                  checked={form[name]}
                  onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.checked }))}
                  className="ml-3 h-5 w-5 shrink-0 accent-green-700"
                />
              ) : (
                <input
                  type={type}
                  required={required}
                  value={form[name]}
                  onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))}
                  className="input mt-1.5"
                />
              )}
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button color="green" disabled={saving} type="submit">
            {saving ? "Saving..." : "Save"}
          </Button>
          <Button onClick={() => { setForm(null); setEditingId(""); }}>Cancel</Button>
        </div>
      </form>
    );
  };

  const title = config.title;
  const showFormControls = ["emergencies", "telemedicine", "medicines"].includes(section);

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-green-700">Administration</p>
          <h1 className="page-title mt-1">{title}</h1>
        </div>
        <Button icon="refresh" onClick={() => void refresh()}>Refresh</Button>
      </header>

      {error && (
        <div role="alert" className="alert-error mb-5 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => void refresh()} className="btn btn-danger-outline shrink-0">Retry</button>
        </div>
      )}

      {config.key && (
        <div className="card mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <form
            className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setSearch(searchInput.trim());
            }}
          >
            <label className="sr-only" htmlFor="admin-search">Search</label>
            <input
              id="admin-search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={`Search ${section}...`}
              className="input min-w-0 flex-1"
            />
            <Button color="blue" icon="search">Search</Button>
          </form>
          <label className="sr-only" htmlFor="admin-filter">Filter {section}</label>
          <select
            id="admin-filter"
            value={filter}
            onChange={(event) => { setPage(1); setFilter(event.target.value); }}
            className="input sm:w-auto"
            aria-label={`Filter ${section}`}
          >
            <option value="">All {section}</option>
            {section === "doctors" && <><option value="true">Verified</option><option value="false">Not verified</option></>}
            {section === "applications" && <><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></>}
            {section === "appointments" && <><option value="Pending">Pending</option><option value="Confirmed">Confirmed</option><option value="Cancelled">Cancelled</option></>}
            {section === "emergencies" && ["Ambulance", "Police", "Fire Brigade", "Blood Bank", "Hospital", "Other"].map((item) => <option key={item} value={item}>{item}</option>)}
            {section === "telemedicine" && <><option value="Scheduled">Scheduled</option><option value="Completed">Completed</option><option value="Cancelled">Cancelled</option></>}
            {section === "medicines" && <><option value="true">Active</option><option value="false">Inactive</option></>}
          </select>
          {showFormControls && <Button color="green" icon="plus" onClick={startCreate}>Add new</Button>}
        </div>
      )}

      {showFormControls && renderForm()}
      {loading && data && (
        <p className="mb-4 text-sm font-medium text-green-700" role="status">
          🔍 Searching…
        </p>
      )}
      {loading && !data ? (
        <div className="loading-state" role="status">
          <p>Loading {title.toLowerCase()}...</p>
        </div>
      ) : error && !data ? (
        <div className="empty-state">
          <p className="empty-state-text">
            No data is available until the request succeeds.
          </p>
          <div className="mt-6">
            <Button icon="refresh" onClick={() => void refresh()} color="green">
              Try again
            </Button>
          </div>
        </div>
      ) : section === "dashboard" ? (
        renderOverview()
      ) : section === "abdm" ? (
        renderAbdm()
      ) : records.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state-title">No {section} found.</p>
          <p className="empty-state-text">
            Try a different search or filter, or go back to the admin dashboard.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {showFormControls && (
              <Button color="green" icon="plus" onClick={startCreate}>Add new</Button>
            )}
            <Button icon="arrowLeft" onClick={() => navigate("/admin")}>
              Back to admin dashboard
            </Button>
          </div>
        </div>
      ) : (
        <>
          {renderRows()}
          {pagination && (
            <div className="mt-4 flex flex-col gap-3 text-base text-gray-600 sm:flex-row sm:items-center sm:justify-between">
              <span>
                {pagination.total} records · page {pagination.page} of {Math.max(pagination.totalPages, 1)}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button icon="chevronLeft" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</Button>
                <Button icon="chevronRight" disabled={page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</Button>
              </div>
            </div>
          )}
        </>
      )}

      {section !== "dashboard" && (
        <div className="mt-8">
          <Button icon="arrowLeft" onClick={() => navigate("/admin")}>
            Back to admin dashboard
          </Button>
        </div>
      )}
    </div>
  );
}

function Table({ headers, children }) {
  return (
    <div className="table-wrap">
      <table className="table-base">
        <thead>
          <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Cell({ children }) {
  return <td>{children || "—"}</td>;
}

function RecordActions({ onEdit, onDelete }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button dense icon="pencil" color="blue" onClick={onEdit}>Edit</Button>
      <Button dense icon="trash" color="red" onClick={onDelete}>Delete</Button>
    </div>
  );
}

export default AdminSection;
