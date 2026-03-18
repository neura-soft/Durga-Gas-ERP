import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  onSnapshot,
  writeBatch,
  doc,
} from "firebase/firestore";

function OpeningBalance() {
  const [customers, setCustomers] = useState([]);
  const [cylinders, setCylinders] = useState([]);

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedCylinders, setSelectedCylinders] = useState([]);
  const [loading, setLoading] = useState(false);

  // SEARCH STATES
  const [customerSearch, setCustomerSearch] = useState("");
  const [cylinderSearch, setCylinderSearch] = useState("");

  // NEW FILTER STATES
  const [gasFilter, setGasFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  /* ================= FETCH DATA ================= */

  useEffect(() => {
    const unsubCustomers = onSnapshot(
      collection(db, "customers"),
      (snapshot) => {
        setCustomers(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );
      }
    );

    const unsubCylinders = onSnapshot(
      collection(db, "cylinders"),
      (snapshot) => {
        setCylinders(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }))
        );
      }
    );

    return () => {
      unsubCustomers();
      unsubCylinders();
    };
  }, []);

  /* ================= HELPERS ================= */

  const toggleCylinder = (cid) => {
    setSelectedCylinders((prev) =>
      prev.includes(cid)
        ? prev.filter((c) => c !== cid)
        : [...prev, cid]
    );
  };

  /* ================= ASSIGN CYLINDERS ================= */

  const handleAssign = async () => {
    if (!selectedCustomer)
      return alert("Select a customer");

    if (selectedCylinders.length === 0)
      return alert("Select at least one cylinder");

    const confirmAssign = window.confirm(
      "Assign selected cylinders to this customer?"
    );
    if (!confirmAssign) return;

    setLoading(true);

    const batch = writeBatch(db);

    selectedCylinders.forEach((cid) => {
      batch.update(doc(db, "cylinders", cid), {
        status: "at_customer",
        currentCustomerId: selectedCustomer,
      });
    });

    await batch.commit();

    setSelectedCustomer("");
    setSelectedCylinders([]);
    setLoading(false);

    alert("Opening balance updated successfully");
  };

  /* ================= FILTERED DATA ================= */

  const filteredCustomers = customers.filter((c) =>
    c.name?.toLowerCase().includes(customerSearch.toLowerCase())
  );

  const availableCylinders = cylinders
    .filter((c) => c.status !== "at_customer") // Only cylinders currently in inventory
    .filter((c) =>
      c.serialNumber?.toLowerCase().includes(cylinderSearch.toLowerCase())
    )
    .filter((c) => (gasFilter === "all" ? true : c.gasType === gasFilter))
    .filter((c) => (statusFilter === "all" ? true : c.status === statusFilter));

  // Quick helper to get selected customer's name for UI feedback
  const getSelectedCustomerName = () => {
    const cust = customers.find((c) => c.id === selectedCustomer);
    return cust ? cust.name : "";
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans pb-10">
      
      {/* HEADER */}
      <div className="border-b border-gray-200/80 pb-5">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
          </div>
          Opening Balance Setup
        </h1>
        <p className="text-gray-500 mt-2 text-sm font-medium ml-13">
          Manually assign existing cylinders to a customer to establish their initial inventory balance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: CUSTOMER SELECT */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col h-full relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-blue-500"></div>
            
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">1</span>
                Select Customer
              </h2>
            </div>

            <div className="relative mb-4">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              <input
                type="text"
                placeholder="Search customers..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm"
              />
            </div>

            {/* Scrollable Customer List instead of native Select */}
            <div className="flex-1 overflow-y-auto max-h-[400px] border border-gray-100 rounded-xl bg-gray-50/50 custom-scrollbar p-2 space-y-1">
              {filteredCustomers.map((cust) => {
                const isSelected = selectedCustomer === cust.id;
                return (
                  <div
                    key={cust.id}
                    onClick={() => setSelectedCustomer(cust.id)}
                    className={`px-4 py-3 rounded-lg cursor-pointer transition-all flex items-center justify-between group ${
                      isSelected 
                        ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" 
                        : "hover:bg-blue-50 text-gray-700 border border-transparent hover:border-blue-100"
                    }`}
                  >
                    <span className="font-semibold text-sm truncate pr-2">{cust.name}</span>
                    {isSelected && (
                      <svg className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    )}
                  </div>
                );
              })}
              {filteredCustomers.length === 0 && (
                <div className="p-4 text-center text-sm text-gray-500">
                  No customers match your search.
                </div>
              )}
            </div>

            {selectedCustomer && (
              <div className="mt-4 p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-3">
                 <svg className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                 <div>
                   <p className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-0.5">Selected Customer</p>
                   <p className="font-bold text-blue-900 leading-tight">{getSelectedCustomerName()}</p>
                 </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CYLINDER SELECT */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden h-full flex flex-col">
            <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500"></div>
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">2</span>
                Assign Cylinders
              </h2>
              <div className="text-sm font-semibold text-gray-500 bg-gray-100 px-3 py-1 rounded-lg">
                <span className="text-indigo-600 font-bold">{selectedCylinders.length}</span> Selected
              </div>
            </div>

            {/* NEW FILTERS BAR */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <div className="relative flex-1">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                <input
                  type="text"
                  placeholder="Search by serial..."
                  value={cylinderSearch}
                  onChange={(e) => setCylinderSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm"
                />
              </div>

              <select
                value={gasFilter}
                onChange={(e) => setGasFilter(e.target.value)}
                className="w-full sm:w-auto px-4 py-2 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm font-medium cursor-pointer"
              >
                <option value="all">All Gases</option>
                <option value="Oxygen">Oxygen</option>
                <option value="Nitrogen">Nitrogen</option>
                <option value="Argon">Argon</option>
                <option value="CO2">CO2</option>
                <option value="DA">DA</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-auto px-4 py-2 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all text-sm font-medium cursor-pointer"
              >
                <option value="all">All Status</option>
                <option value="filled">Filled Only</option>
                <option value="empty">Empty Only</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {availableCylinders.map((c) => {
                  const isSelected = selectedCylinders.includes(c.id);
                  const isFilled = c.status === "filled";
                  
                  return (
                    <div
                      key={c.id}
                      onClick={() => toggleCylinder(c.id)}
                      className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 relative overflow-hidden group flex flex-col justify-between min-h-[100px] ${
                        isSelected
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-500/20"
                          : "bg-white border-gray-100 hover:border-indigo-300 hover:bg-indigo-50/50"
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-2 right-2 text-white">
                          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                        </div>
                      )}
                      
                      <div>
                        <p className={`font-extrabold text-sm mb-1 pr-5 ${isSelected ? "text-white" : "text-gray-900 group-hover:text-indigo-700"}`}>
                          {c.serialNumber}
                        </p>
                        <p className={`text-xs font-medium uppercase tracking-wider ${isSelected ? "text-indigo-200" : "text-gray-400"}`}>
                          {c.gasType}
                        </p>
                      </div>

                      {/* Status Indicator */}
                      <div className="mt-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                          isSelected 
                            ? "bg-white/20 text-white border-white/30" 
                            : isFilled 
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                              : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}>
                          {!isSelected && (
                            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${isFilled ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
                          )}
                          {c.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {availableCylinders.length === 0 && (
                <div className="p-12 text-center text-sm text-gray-500 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                  <svg className="w-12 h-12 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
                  No available cylinders match your search criteria.
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* ACTION BAR */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between sticky bottom-4 z-10">
        <div className="hidden sm:block">
          {selectedCustomer && selectedCylinders.length > 0 ? (
            <p className="text-sm text-gray-600 font-medium">
              Ready to assign <span className="font-bold text-gray-900">{selectedCylinders.length} cylinders</span> to <span className="font-bold text-gray-900">{getSelectedCustomerName()}</span>
            </p>
          ) : (
            <p className="text-sm text-gray-400 font-medium">
              Select a customer and at least one cylinder to continue.
            </p>
          )}
        </div>
        
        <button
          onClick={handleAssign}
          disabled={loading || !selectedCustomer || selectedCylinders.length === 0}
          className={`w-full sm:w-auto px-8 py-3 rounded-xl font-bold transition-all shadow-sm flex justify-center items-center gap-2 ${
            !selectedCustomer || selectedCylinders.length === 0
              ? "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
              : "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white hover:shadow focus:ring-4 focus:ring-emerald-100"
          }`}
        >
          {loading ? (
             <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
              Confirm Assignment
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default OpeningBalance;