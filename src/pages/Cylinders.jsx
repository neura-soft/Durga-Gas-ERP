import { useEffect, useState } from "react";
import { db } from "../firebase";
import { useNavigate } from "react-router-dom";
import {
  collection,
  addDoc,
  onSnapshot,
  deleteDoc, // Kept untouched as per your original file
  doc,
  updateDoc,
} from "firebase/firestore";

function Cylinders() {
  const navigate = useNavigate();
  const [serialNumber, setSerialNumber] = useState("");
  const [gasType, setGasType] = useState("");
  const [status, setStatus] = useState("empty");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [cylinders, setCylinders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  // NEW FILTER STATES
  const [statusFilter, setStatusFilter] = useState("all");
  const [gasFilter, setGasFilter] = useState("all");
  const [sortOption, setSortOption] = useState("serial_asc");

  const cylindersCollection = collection(db, "cylinders");

  /* ================= FETCH CYLINDERS ================= */

  useEffect(() => {
    const unsubscribe = onSnapshot(cylindersCollection, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setCylinders(data);
    });

    return () => unsubscribe();
  }, []);

  /* ================= FETCH CUSTOMERS ================= */

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "customers"), (snapshot) => {
      setCustomers(
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    });

    return () => unsubscribe();
  }, []);

  const resetForm = () => {
    setSerialNumber("");
    setGasType("");
    setStatus("empty");
    setSelectedCustomerId("");
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedSerial = serialNumber.trim();

    if (!trimmedSerial) {
      alert("Serial number required");
      return;
    }

    const duplicate = cylinders.find(
      (c) =>
        c.serialNumber?.toLowerCase() === trimmedSerial.toLowerCase() &&
        c.id !== editingId
    );

    if (duplicate) {
      alert("Cylinder with this serial number already exists");
      return;
    }

    if (editingId) {
      await updateDoc(doc(db, "cylinders", editingId), {
        serialNumber: trimmedSerial,
        gasType,
        status,
        currentCustomerId:
          status === "at_customer" ? selectedCustomerId : null,
      });
    } else {
      await addDoc(cylindersCollection, {
        serialNumber: trimmedSerial,
        gasType,
        status: "empty",
        currentCustomerId: null,
        createdAt: new Date(),
      });
    }

    resetForm();
  };

  const deleteCylinder = async (id) => {
    await deleteDoc(doc(db, "cylinders", id));
  };

  const startEdit = (cylinder) => {
    setSerialNumber(cylinder.serialNumber);
    setGasType(cylinder.gasType || "");
    setStatus(cylinder.status || "empty");
    setSelectedCustomerId(cylinder.currentCustomerId || "");
    setEditingId(cylinder.id);
  };

  const getStatusBadge = (status) => {
    const styles = {
      filled: "bg-emerald-100 text-emerald-700 border-emerald-200",
      empty: "bg-amber-100 text-amber-700 border-amber-200",
      at_customer: "bg-indigo-100 text-indigo-700 border-indigo-200",
    };

    const selectedStyle = styles[status] || "bg-gray-100 text-gray-700 border-gray-200";

    return (
      <span
        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${selectedStyle}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full mr-2 ${
          status === 'filled' ? 'bg-emerald-500' : 
          status === 'empty' ? 'bg-amber-500' : 
          'bg-indigo-500'
        }`}></span>
        {status.replace("_", " ")}
      </span>
    );
  };

  const getCustomerName = (customerId) => {
    if (!customerId) return "-";
    const customer = customers.find((c) => c.id === customerId);
    return customer ? customer.name : "Unknown";
  };

  /* ================= FILTER + SORT ================= */

  const filteredCylinders = cylinders
    .filter((cyl) =>
      cyl.serialNumber.toLowerCase().includes(search.toLowerCase())
    )
    .filter((cyl) =>
      statusFilter === "all" ? true : cyl.status === statusFilter
    )
    .filter((cyl) =>
      gasFilter === "all" ? true : cyl.gasType === gasFilter
    )
    .sort((a, b) => {
      switch (sortOption) {
        case "serial_asc":
          return a.serialNumber.localeCompare(b.serialNumber, undefined, {
            numeric: true,
          });
        case "serial_desc":
          return b.serialNumber.localeCompare(a.serialNumber, undefined, {
            numeric: true,
          });
        case "gas_asc":
          return a.gasType.localeCompare(b.gasType);
        case "gas_desc":
          return b.gasType.localeCompare(a.gasType);
        default:
          return 0;
      }
    });

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans">
      
      {/* Header */}
      <div className="border-b border-gray-200/80 pb-5">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          Cylinder Management
        </h1>
        <p className="text-gray-500 mt-2 text-sm font-medium">
          Register new cylinders, update statuses, and track inventory.
        </p>
      </div>

      {/* FORM CARD */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute top-0 left-0 w-2 h-full bg-blue-500"></div>
        
        <h2 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
          {editingId ? (
            <>
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              Edit Cylinder Details
            </>
          ) : (
            <>
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Register New Cylinder
            </>
          )}
        </h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Serial Number</label>
            <input
              type="text"
              placeholder="e.g. OXY-1024"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Gas Type</label>
            <select
              value={gasType}
              onChange={(e) => setGasType(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-gray-700"
              required
            >
              <option value="">Select Gas Type</option>
              <option value="Oxygen">Oxygen</option>
              <option value="Nitrogen">Nitrogen</option>
              <option value="Argon">Argon</option>
              <option value="CO2">CO2</option>
              <option value="DA">DA</option>
            </select>
          </div>

          {editingId && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-gray-700"
              >
                <option value="filled">Filled</option>
                <option value="empty">Empty</option>
                <option value="at_customer">At Customer</option>
              </select>
            </div>
          )}

          {editingId && status === "at_customer" && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Assign Customer</label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all text-gray-700"
                required
              >
                <option value="">Select Customer</option>
                {customers.map((cust) => (
                  <option key={cust.id} value={cust.id}>
                    {cust.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={`${editingId && status === "at_customer" ? "md:col-span-4" : ""} ${editingId && status !== "at_customer" ? "md:col-span-1" : ""}`}>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold p-2.5 rounded-xl transition-all shadow-sm hover:shadow focus:ring-4 focus:ring-blue-100 flex justify-center items-center gap-2"
            >
              {editingId ? "Update Cylinder" : "Add Cylinder"}
            </button>
          </div>
        </form>
      </div>

      {/* SEARCH + FILTERS BAR */}
      <div className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-3 items-center">
        
        <div className="relative w-full md:flex-1">
          <svg className="absolute left-3 top-3 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search by serial number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
          />
        </div>

        <div className="flex w-full md:w-auto gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 md:w-40 bg-gray-50 border border-gray-200 text-gray-600 text-sm font-medium py-2 px-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="filled">Filled</option>
            <option value="empty">Empty</option>
            <option value="at_customer">At Customer</option>
          </select>

          <select
            value={gasFilter}
            onChange={(e) => setGasFilter(e.target.value)}
            className="flex-1 md:w-36 bg-gray-50 border border-gray-200 text-gray-600 text-sm font-medium py-2 px-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer"
          >
            <option value="all">All Gas</option>
            <option value="Oxygen">Oxygen</option>
            <option value="Nitrogen">Nitrogen</option>
            <option value="Argon">Argon</option>
            <option value="CO2">CO2</option>
            <option value="DA">DA</option>
          </select>

          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="flex-1 md:w-36 bg-gray-50 border border-gray-200 text-gray-600 text-sm font-medium py-2 px-3 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer"
          >
            <option value="serial_asc">Serial ↑</option>
            <option value="serial_desc">Serial ↓</option>
            <option value="gas_asc">Gas ↑</option>
            <option value="gas_desc">Gas ↓</option>
          </select>
        </div>
      </div>

      {/* DATA TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/5">Serial Number</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/5">Gas Type</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/5">Status</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/4">Assigned Customer</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCylinders.map((cylinder) => (
                <tr key={cylinder.id} className="hover:bg-blue-50/30 transition-colors group">
                  <td className="p-4">
                    <button
                      onClick={() => navigate(`/cylinders/${cylinder.id}`)}
                      className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 font-bold hover:underline"
                    >
                      {cylinder.serialNumber}
                      <svg className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </button>
                  </td>
                  <td className="p-4 font-medium text-gray-700">
                    <span className="bg-gray-100 text-gray-700 py-1 px-2.5 rounded-lg text-sm border border-gray-200">
                      {cylinder.gasType}
                    </span>
                  </td>
                  <td className="p-4">
                    {getStatusBadge(cylinder.status)}
                  </td>
                  <td className="p-4 text-gray-600 font-medium">
                    {cylinder.status === "at_customer" ? (
                      <span className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">
                          {getCustomerName(cylinder.currentCustomerId).charAt(0)}
                        </div>
                        {getCustomerName(cylinder.currentCustomerId)}
                      </span>
                    ) : (
                      <span className="text-gray-400 italic">—</span>
                    )}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => startEdit(cylinder)}
                      className="text-gray-400 hover:text-blue-600 bg-white hover:bg-blue-50 border border-transparent hover:border-blue-100 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all inline-flex items-center gap-1.5"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                      Edit
                    </button>
                  </td>
                </tr>
              ))}

              {filteredCylinders.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-12 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400 space-y-3">
                      <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                      <p className="text-lg font-medium text-gray-500">No cylinders found</p>
                      <p className="text-sm">Try adjusting your search or filters.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Cylinders;