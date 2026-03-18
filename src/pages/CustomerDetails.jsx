import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { db } from "../firebase";
import {
  doc,
  getDoc,
  collection,
  onSnapshot,
  writeBatch,
  addDoc,
  updateDoc,
  query,
  where,
  getDocs,
} from "firebase/firestore";

function CustomerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState(null);
  const [cylinders, setCylinders] = useState([]);
  const [challans, setChallans] = useState([]);

  const [dcNumber, setDcNumber] = useState("");
  const [dcDate, setDcDate] = useState("");
  const [selectedFull, setSelectedFull] = useState([]);
  const [selectedEmpty, setSelectedEmpty] = useState([]);
  const [editingDcId, setEditingDcId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [searchFull, setSearchFull] = useState("");
  const [searchEmpty, setSearchEmpty] = useState("");

  // NEW: Date Range Filter States
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");

  /* ================= FETCH DATA ================= */

  useEffect(() => {
    const fetchCustomer = async () => {
      const snap = await getDoc(doc(db, "customers", id));
      if (snap.exists()) setCustomer(snap.data());
    };
    fetchCustomer();
  }, [id]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "cylinders"), (snapshot) => {
      setCylinders(
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const q = query(
      collection(db, "deliveryChallans"),
      where("customerId", "==", id)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      setChallans(
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    });

    return () => unsub();
  }, [id]);

  /* ================= HELPERS ================= */

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    return `${day}-${month}-${year}`;
  };

  const toggleFull = (cid) => {
    setSelectedFull((prev) =>
      prev.includes(cid) ? prev.filter((c) => c !== cid) : [...prev, cid]
    );
  };

  const toggleEmpty = (cid) => {
    setSelectedEmpty((prev) =>
      prev.includes(cid) ? prev.filter((c) => c !== cid) : [...prev, cid]
    );
  };

  const resetForm = () => {
    setDcNumber("");
    setDcDate("");
    setSelectedFull([]);
    setSelectedEmpty([]);
    setEditingDcId(null);
  };

  const getGasBadge = (gas, isSelected = false) => {
    const colors = {
      Oxygen: isSelected ? "bg-white/20 text-white" : "bg-blue-100 text-blue-700 border-blue-200",
      Nitrogen: isSelected ? "bg-white/20 text-white" : "bg-indigo-100 text-indigo-700 border-indigo-200",
      Argon: isSelected ? "bg-white/20 text-white" : "bg-sky-100 text-sky-700 border-sky-200",
      CO2: isSelected ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-700 border-emerald-200",
      DA: isSelected ? "bg-white/20 text-white" : "bg-amber-100 text-amber-700 border-amber-200",
    };

    return (
      <span
        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
          colors[gas] || (isSelected ? "bg-white/20 text-white" : "bg-gray-100 text-gray-700 border-gray-200")
        }`}
      >
        {gas}
      </span>
    );
  };

  /* ================= CSV EXPORT FUNCTION ================= */

  const downloadReport = () => {
    if (!customer) return;

    let csvContent = `Customer Report,${customer.name}\n`;
    csvContent += `Phone,${customer.phone || 'N/A'}\n`;
    csvContent += `GSTIN,${customer.gstin || 'N/A'}\n`;
    
    if (filterStartDate || filterEndDate) {
      csvContent += `Filtered Period,${filterStartDate ? formatDateDisplay(filterStartDate) : 'Start'} to ${filterEndDate ? formatDateDisplay(filterEndDate) : 'Present'}\n`;
    }
    csvContent += `\n`;

    // 1. Current Holding Summary
    csvContent += `CURRENTLY HOLDING,Total:,${emptyWithCustomer.length}\n`;
    csvContent += "S.No,Cylinder Number,Gas Type\n";
    emptyWithCustomer.forEach((cyl, index) => {
      csvContent += `${index + 1},${cyl.serialNumber},${cyl.gasType}\n`;
    });
    csvContent += "\n";

    // 2. Transaction History
    csvContent += `DELIVERY HISTORY\n`;
    csvContent += "Date,DC Number,Given (Full),Taken (Empty)\n";
    
    // Uses the sorted & filtered list so it matches what they see on screen
    const exportChallans = [...sortedChallans].sort((a, b) => {
        return new Date(a.dcDate) - new Date(b.dcDate);
    });

    exportChallans.forEach((dc) => {
      const date = formatDateDisplay(dc.dcDate);
      const given = dc.fullCylinderIds?.map(cid => cylinders.find(c => c.id === cid)?.serialNumber).filter(Boolean).join(" | ") || "None";
      const taken = dc.emptyCylinderIds?.map(cid => cylinders.find(c => c.id === cid)?.serialNumber).filter(Boolean).join(" | ") || "None";
      
      csvContent += `${date},${dc.dcNumber},"${given}","${taken}"\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    
    link.setAttribute("href", url);
    link.setAttribute("download", `${customer.name.replace(/\s+/g, '_')}_Statement.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  /* ================= SAVE / UPDATE DC ================= */

  const handleSaveDC = async () => {
    if (!dcNumber) return alert("DC Number required");
    if (!dcDate) return alert("DC Date required");
    if (selectedFull.length === 0 && selectedEmpty.length === 0)
      return alert("Select at least one cylinder");

    setLoading(true);

    const duplicateQuery = query(
      collection(db, "deliveryChallans"),
      where("dcNumber", "==", dcNumber)
    );

    const duplicateSnap = await getDocs(duplicateQuery);

    if (!editingDcId && !duplicateSnap.empty) {
      alert("DC Number already exists");
      setLoading(false);
      return;
    }

    const batch = writeBatch(db);

    if (editingDcId) {
      const oldDc = challans.find((dc) => dc.id === editingDcId);
      oldDc.fullCylinderIds?.forEach((cid) => {
        batch.update(doc(db, "cylinders", cid), { status: "filled", currentCustomerId: null });
      });
      oldDc.emptyCylinderIds?.forEach((cid) => {
        batch.update(doc(db, "cylinders", cid), { status: "at_customer", currentCustomerId: id });
      });
    }

    selectedFull.forEach((cid) => {
      batch.update(doc(db, "cylinders", cid), { status: "at_customer", currentCustomerId: id });
    });

    selectedEmpty.forEach((cid) => {
      batch.update(doc(db, "cylinders", cid), { status: "empty", currentCustomerId: null });
    });

    await batch.commit();

    if (editingDcId) {
      await updateDoc(doc(db, "deliveryChallans", editingDcId), {
        dcNumber,
        dcDate,
        fullCylinderIds: selectedFull,
        emptyCylinderIds: selectedEmpty,
      });
    } else {
      await addDoc(collection(db, "deliveryChallans"), {
        customerId: id,
        dcNumber,
        dcDate,
        fullCylinderIds: selectedFull,
        emptyCylinderIds: selectedEmpty,
        createdAt: new Date(),
      });
    }

    resetForm();
    setLoading(false);
  };

  const handleDeleteDC = async (dc) => {
    if (!window.confirm("Delete this DC?")) return;
    const batch = writeBatch(db);
    dc.fullCylinderIds?.forEach((cid) => {
      batch.update(doc(db, "cylinders", cid), { status: "filled", currentCustomerId: null });
    });
    dc.emptyCylinderIds?.forEach((cid) => {
      batch.update(doc(db, "cylinders", cid), { status: "at_customer", currentCustomerId: id });
    });
    batch.delete(doc(db, "deliveryChallans", dc.id));
    await batch.commit();
  };

  const handleEditDC = (dc) => {
    setDcNumber(dc.dcNumber);
    setDcDate(dc.dcDate);
    setSelectedFull(dc.fullCylinderIds || []);
    setSelectedEmpty(dc.emptyCylinderIds || []);
    setEditingDcId(dc.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  /* ================= FILTERS & SORTING ================= */

  const fullAvailable = cylinders
    .filter((c) => c.status === "filled")
    .filter((c) => c.serialNumber?.toLowerCase().includes(searchFull.toLowerCase()));

  const emptyWithCustomer = cylinders
    .filter((c) => c.status === "at_customer" && c.currentCustomerId === id)
    .filter((c) => c.serialNumber?.toLowerCase().includes(searchEmpty.toLowerCase()));

  // NEW: Filter challans based on selected date range before sorting
  const filteredChallans = challans.filter((dc) => {
    if (!dc.dcDate) return true;
    let isMatch = true;
    if (filterStartDate && dc.dcDate < filterStartDate) isMatch = false;
    if (filterEndDate && dc.dcDate > filterEndDate) isMatch = false;
    return isMatch;
  });

  const sortedChallans = [...filteredChallans].sort((a, b) => {
    const timeA = a.createdAt?.seconds || 0;
    const timeB = b.createdAt?.seconds || 0;
    return timeB - timeA;
  });

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="text-gray-500 font-medium animate-pulse">Loading customer data...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 font-sans pb-10 px-4">
      {/* HEADER */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-indigo-50 rounded-full blur-3xl opacity-60"></div>
        
        <div className="flex justify-between items-center mb-6 relative z-10">
          <button
            onClick={() => navigate("/customers")}
            className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors text-sm font-semibold group"
          >
            <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
            Back to Customers
          </button>

          <button
            onClick={downloadReport}
            className="inline-flex items-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2 rounded-lg text-sm font-bold transition-all border border-indigo-200 shadow-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Download Report
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center text-2xl font-extrabold shadow-lg shrink-0">
              {customer.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">{customer.name}</h1>
              <div className="flex flex-wrap items-center gap-4 mt-2">
                <p className="text-gray-500 font-medium flex items-center gap-1.5 text-sm">
                  <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                  {customer.phone || "No phone provided"}
                </p>
                {customer.gstin && (
                  <p className="text-gray-500 font-medium flex items-center gap-1.5 text-sm">
                    <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" /></svg>
                    GSTIN: <span className="uppercase tracking-wider font-bold text-gray-700">{customer.gstin}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 border border-indigo-100 rounded-xl px-5 py-3 flex items-center gap-4">
            <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" /></svg>
            </div>
            <div>
              <p className="text-xs text-indigo-400 uppercase font-bold tracking-wider mb-0.5">Currently Holding</p>
              <p className="text-2xl font-extrabold text-indigo-900 leading-none">
                {emptyWithCustomer.length} <span className="text-base font-semibold text-indigo-600">Cylinders</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CREATE / EDIT DC SECTION */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 relative">
        {editingDcId && <div className="absolute top-0 left-0 w-full h-1 bg-yellow-400 rounded-t-2xl"></div>}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            {editingDcId ? "Edit Delivery Challan" : "Create Delivery Challan"}
          </h2>
          {editingDcId && <button onClick={resetForm} className="text-sm font-semibold text-gray-400 hover:text-gray-600">Cancel Edit</button>}
        </div>

        <div className="grid md:grid-cols-3 gap-4 mb-8 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">DC Number</label>
            <input type="text" placeholder="e.g. DC-1001" value={dcNumber} onChange={(e) => setDcNumber(e.target.value)} className="w-full bg-white border border-gray-200 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">DC Date</label>
            <input type="date" value={dcDate} onChange={(e) => setDcDate(e.target.value)} className="w-full bg-white border border-gray-200 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="flex items-end">
            <button onClick={handleSaveDC} disabled={loading} className={`w-full font-bold p-2.5 rounded-xl text-white shadow-sm transition-all ${editingDcId ? "bg-yellow-500 hover:bg-yellow-600" : "bg-blue-600 hover:bg-blue-700"}`}>
              {loading ? "Processing..." : editingDcId ? "Update Challan" : "Save Challan"}
            </button>
          </div>
        </div>

        {/* CYLINDER SELECTION GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-blue-500"></span> Giving (Full)</h3>
              <span className="text-sm font-bold text-blue-600">{selectedFull.length} selected</span>
            </div>
            <input type="text" placeholder="Search serial..." value={searchFull} onChange={(e) => setSearchFull(e.target.value)} className="w-full mb-3 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[250px] overflow-y-auto p-2 border rounded-xl custom-scrollbar">
              {fullAvailable.map((c) => (
                <div key={c.id} onClick={() => toggleFull(c.id)} className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${selectedFull.includes(c.id) ? "bg-blue-600 border-blue-600 text-white shadow-md" : "bg-white border-gray-100 hover:border-blue-200"}`}>
                  <p className="font-bold text-sm truncate">{c.serialNumber}</p>
                  <div className="mt-1">{getGasBadge(c.gasType, selectedFull.includes(c.id))}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-purple-500"></span> Taking (Empty)</h3>
              <span className="text-sm font-bold text-purple-600">{selectedEmpty.length} selected</span>
            </div>
            <input type="text" placeholder="Search serial..." value={searchEmpty} onChange={(e) => setSearchEmpty(e.target.value)} className="w-full mb-3 p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-purple-500" />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[250px] overflow-y-auto p-2 border rounded-xl custom-scrollbar">
              {emptyWithCustomer.map((c) => (
                <div key={c.id} onClick={() => toggleEmpty(c.id)} className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${selectedEmpty.includes(c.id) ? "bg-purple-600 border-purple-600 text-white shadow-md" : "bg-white border-gray-100 hover:border-purple-200"}`}>
                  <p className="font-bold text-sm truncate">{c.serialNumber}</p>
                  <div className="mt-1">{getGasBadge(c.gasType, selectedEmpty.includes(c.id))}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* DELIVERY HISTORY - COMPACT CARDS */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        
        {/* NEW DATE FILTER HEADER */}
        <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-gray-800">Delivery History</h2>
          
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <input 
              type="date" 
              value={filterStartDate} 
              onChange={(e) => setFilterStartDate(e.target.value)}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 text-gray-600"
            />
            <span className="text-gray-400 text-sm font-medium">to</span>
            <input 
              type="date" 
              value={filterEndDate} 
              onChange={(e) => setFilterEndDate(e.target.value)}
              className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 text-gray-600"
            />
            
            {(filterStartDate || filterEndDate) && (
              <button 
                onClick={() => { setFilterStartDate(""); setFilterEndDate(""); }}
                className="text-xs font-bold text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 py-1.5 rounded-lg transition-colors"
              >
                Clear
              </button>
            )}
            
            <span className="bg-white px-3 py-1.5 rounded-lg text-sm font-semibold text-gray-600 border border-gray-200 ml-auto sm:ml-2">
              Showing: {sortedChallans.length}
            </span>
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {sortedChallans.length === 0 ? (
            <div className="text-center py-10 text-gray-500">
              {challans.length === 0 ? "No delivery history yet." : "No records found for the selected date range."}
            </div>
          ) : (
            sortedChallans.map((dc) => (
              <div key={dc.id} className="p-4 sm:p-5 hover:bg-gray-50/80 transition-all group relative">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-black text-gray-900 tracking-tight">{dc.dcNumber}</span>
                    <span className="flex items-center gap-1.5 text-sm font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      {formatDateDisplay(dc.dcDate)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg text-xs font-bold">
                      {dc.fullCylinderIds?.length || 0} Given
                    </span>
                    <span className="flex items-center gap-1 px-3 py-1 bg-purple-50 text-purple-700 border border-purple-100 rounded-lg text-xs font-bold">
                      {dc.emptyCylinderIds?.length || 0} Taken
                    </span>
                    <div className="flex gap-2 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEditDC(dc)} className="p-2 bg-yellow-50 text-yellow-600 rounded-lg border border-yellow-100 hover:bg-yellow-100 transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                      </button>
                      <button onClick={() => handleDeleteDC(dc)} className="p-2 bg-red-50 text-red-600 rounded-lg border border-red-100 hover:bg-red-100 transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white/50 p-3 rounded-xl border border-gray-50">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Delivered Full</p>
                    <div className="flex flex-wrap gap-2">
                      {dc.fullCylinderIds?.length > 0 ? dc.fullCylinderIds.map(cid => (
                        <span key={cid} className="text-xs font-bold bg-white border border-gray-200 px-2 py-1 rounded shadow-sm text-gray-700">
                          {cylinders.find(c => c.id === cid)?.serialNumber || "..."}
                        </span>
                      )) : <span className="text-xs text-gray-300 italic">None</span>}
                    </div>
                  </div>
                  <div className="bg-white/50 p-3 rounded-xl border border-gray-50">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Returned Empty</p>
                    <div className="flex flex-wrap gap-2">
                      {dc.emptyCylinderIds?.length > 0 ? dc.emptyCylinderIds.map(cid => (
                        <span key={cid} className="text-xs font-bold bg-white border border-gray-200 px-2 py-1 rounded shadow-sm text-gray-700">
                          {cylinders.find(c => c.id === cid)?.serialNumber || "..."}
                        </span>
                      )) : <span className="text-xs text-gray-300 italic">None</span>}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default CustomerDetails;