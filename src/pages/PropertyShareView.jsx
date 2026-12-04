import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import API from "../lib/axios";

const formatDate = (value) => {
  if (!value) return "";
  const text = String(value);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return text;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

const PropertyShareView = () => {
  const { token } = useParams();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    API.get(`/property-shares/${token}`, { skipAuthRedirect: true })
      .then((res) => {
        if (!active) return;
        setProperties(Array.isArray(res.data?.properties) ? res.data.properties : []);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "This view link could not be opened");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-[#0E2F4B] text-white px-6 py-4">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-xl font-semibold">Property view</h1>
          <p className="text-sm text-slate-200 mt-1">View only. You cannot add, edit, or delete properties or files.</p>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-6 py-6 space-y-4">
        {loading && <p className="text-sm text-slate-500">Loading properties...</p>}
        {!loading && error && <p className="text-sm text-red-600">{error}</p>}
        {!loading && !error && properties.length === 0 && (
          <p className="text-sm text-slate-500">No properties are available on this link.</p>
        )}
        {properties.map((property) => (
          <section key={property.asset_id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-lg font-semibold text-slate-900">{property.name}</h2>
            <p className="text-xs text-slate-500 mt-1">{property.asset_type_name || "Property"} · {property.asset_id}</p>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-slate-500">Location</dt>
                <dd className="font-medium text-slate-800">{property.location || "—"}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Land area</dt>
                <dd className="font-medium text-slate-800">
                  {property.land_area_sqft != null ? `${property.land_area_sqft} sqft` : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Tax due date</dt>
                <dd className="font-medium text-slate-800">{formatDate(property.tax_due_date) || "—"}</dd>
              </div>
            </dl>
            {property.details?.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-semibold text-slate-800 mb-2">Details</h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {property.details.map((detail) => (
                    <div key={`${property.asset_id}-${detail.label}`}>
                      <dt className="text-slate-500">{detail.label}</dt>
                      <dd className="text-slate-800">{detail.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-slate-800 mb-2">Files</h3>
              {property.files?.length ? (
                <ul className="space-y-1 text-sm">
                  {property.files.map((file) => (
                    <li key={file.id}>
                      {file.url ? (
                        <a href={file.url} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline">
                          {file.name}{file.file_name ? ` (${file.file_name})` : ""}
                        </a>
                      ) : (
                        <span className="text-slate-700">{file.name}</span>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No files.</p>
              )}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
};

export default PropertyShareView;
