import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  onSnapshot,
  writeBatch,
  doc,
  addDoc,
} from "firebase/firestore";

function Filling() {
  const [cylinders, setCylinders] = useState([]);
  const [selectedCylinders, setSelectedCylinders] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "cylinders"),
      (snapshot) => {
        const emptyCylinders = snapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .filter((cyl) => cyl.status === "empty");

        setCylinders(emptyCylinders);
      }
    );

    return () => unsubscribe();
  }, []);

  const toggleCylinder = (id) => {
    if (selectedCylinders.includes(id)) {
      setSelectedCylinders(selectedCylinders.filter((c) => c !== id));
    } else {
      setSelectedCylinders([...selectedCylinders, id]);
    }
  };

  const toggleSelectAll = () => {
    const filteredIds = filteredCylinders.map((cyl) => cyl.id);
    // Check if all filtered items are already in selectedCylinders
    const allSelected = filteredIds.every((id) => selectedCylinders.includes(id));
    
    if (allSelected && filteredIds.length > 0) {
      // Deselect all filtered
      setSelectedCylinders(selectedCylinders.filter(id => !filteredIds.includes(id)));
    } else {
      // Select all filtered (keeping already selected ones)
      const newSelections = new Set([...selectedCylinders, ...filteredIds]);
      setSelectedCylinders(Array.from(newSelections));
    }
  };

  const handleFilling = async () => {
    if (selectedCylinders.length === 0) {
      alert("Select cylinders to fill");
      return;
    }

    setLoading(true);

    const batch = writeBatch(db);

    selectedCylinders.forEach((id) => {
      const ref = doc(db, "cylinders", id);
      batch.update(ref, {
        status: "filled",
        currentCustomerId: null,
        lastFilledDate: new Date(),
      });
    });

    await batch.commit();

    await addDoc(collection(db, "transactions"), {
      type: "filling",
      cylinderIds: selectedCylinders,
      createdAt: new Date(),
    });

    setSelectedCylinders([]);
    setLoading(false);
  };

  const filteredCylinders = cylinders.filter((cyl) =>
    cyl.serialNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto space-y-8 font-sans pb-10">
      
      {/* HEADER */}
      <div className="border-b border-gray-200/80 pb-5">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-sm">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          </div>
          Filling Plant
        </h1>
        <p className="text-gray-500 mt-2 text-sm font-medium ml-13">
          Select empty cylinders to mark them as filled and ready for dispatch.
        </p>
      </div>

      {/* Control Bar (Search + Action) */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4 sticky top-0 z-10">
        
        <div className="relative w-full md:w-96">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search empty cylinders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
          />
        </div>

        <button
          onClick={handleFilling}
          disabled={loading || selectedCylinders.length === 0}
          className={`flex items-center justify-center gap-2 px-6 py-3 md:py-2.5 rounded-xl font-semibold transition-all shadow-sm w-full md:w-auto ${
            selectedCylinders.length > 0 && !loading
              ? "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white hover:shadow focus:ring-4 focus:ring-emerald-100"
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
          }`}
        >
          {loading ? (
             <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
              Fill Selected ({selectedCylinders.length})
            </>
          )}
        </button>

      </div>

      {/* ================= MOBILE VIEW ================= */}
      <div className="space-y-4 md:hidden">
        {filteredCylinders.length > 0 && (
           <div className="flex items-center justify-between px-2 mb-2">
             <span className="text-sm font-bold text-gray-500 uppercase tracking-wider">Empty Inventory</span>
             <button 
                onClick={toggleSelectAll}
                className="text-sm font-semibold text-emerald-600"
             >
                {selectedCylinders.length === filteredCylinders.length ? "Deselect All" : "Select All"}
             </button>
           </div>
        )}

        {filteredCylinders.map((cyl) => {
          const isSelected = selectedCylinders.includes(cyl.id);
          return (
            <div
              key={cyl.id}
              onClick={() => toggleCylinder(cyl.id)}
              className={`p-5 rounded-2xl shadow-sm border-2 cursor-pointer transition-all duration-200 relative overflow-hidden ${
                isSelected
                  ? "border-emerald-500 bg-emerald-50/50"
                  : "border-transparent bg-white border-gray-100"
              }`}
            >
              {isSelected && (
                <div className="absolute top-0 right-0 w-12 h-12 bg-emerald-500 rounded-bl-3xl flex items-start justify-end p-2 text-white">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                </div>
              )}
              
              <div className="flex items-center gap-3 mb-3">
                <div className={`w-3 h-3 rounded-full ${isSelected ? 'bg-emerald-500' : 'bg-gray-300'}`}></div>
                <p className={`font-extrabold text-lg ${isSelected ? 'text-emerald-900' : 'text-gray-900'}`}>
                  {cyl.serialNumber}
                </p>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white p-2 rounded-lg border border-gray-100">
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-0.5">Capacity</p>
                  <p className="text-sm font-semibold text-gray-700">{cyl.capacity || "N/A"}</p>
                </div>
                <div className="bg-white p-2 rounded-lg border border-gray-100">
                  <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-0.5">Hydro Due</p>
                  <p className="text-sm font-semibold text-gray-700">{cyl.hydroTestDue || "N/A"}</p>
                </div>
              </div>
            </div>
          );
        })}

        {filteredCylinders.length === 0 && (
          <div className="text-center py-12 px-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-800 mb-1">No empty cylinders</h3>
            <p className="text-gray-500">There are no empty cylinders ready for filling right now.</p>
          </div>
        )}
      </div>

      {/* ================= DESKTOP VIEW ================= */}
      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-gray-50/80 border-b border-gray-100">
            <tr>
              <th className="p-4 w-16 text-center">
                <input
                  type="checkbox"
                  checked={
                    filteredCylinders.length > 0 &&
                    filteredCylinders.every(cyl => selectedCylinders.includes(cyl.id))
                  }
                  onChange={toggleSelectAll}
                  className="w-5 h-5 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500 cursor-pointer transition-all"
                />
              </th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Serial Number</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Capacity</th>
              <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Hydro Due Date</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {filteredCylinders.map((cyl) => {
              const isSelected = selectedCylinders.includes(cyl.id);
              return (
                <tr
                  key={cyl.id}
                  onClick={() => toggleCylinder(cyl.id)}
                  className={`transition-colors cursor-pointer group ${
                    isSelected ? "bg-emerald-50/40" : "hover:bg-gray-50"
                  }`}
                >
                  <td className="p-4 text-center">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}} // handled by tr click
                      onClick={(e) => e.stopPropagation()} // let tr handle click unless direct click on checkbox
                      className="w-5 h-5 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500 cursor-pointer transition-all pointer-events-none"
                    />
                  </td>
                  <td className="p-4 font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">
                    {cyl.serialNumber}
                  </td>
                  <td className="p-4 text-gray-600 font-medium">
                    {cyl.capacity || <span className="text-gray-400 italic">Not set</span>}
                  </td>
                  <td className="p-4 text-gray-600 font-medium">
                    {cyl.hydroTestDue || <span className="text-gray-400 italic">Not set</span>}
                  </td>
                </tr>
              );
            })}

            {filteredCylinders.length === 0 && (
              <tr>
                <td colSpan="4" className="p-16 text-center">
                   <div className="flex flex-col items-center justify-center text-gray-400 space-y-3">
                     <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                     </svg>
                     <p className="text-lg font-medium text-gray-500">No empty cylinders found</p>
                     <p className="text-sm">Check back later or adjust your search.</p>
                   </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Filling;