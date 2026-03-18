import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";

function Summary() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [results, setResults] = useState([]); 
  const [customers, setCustomers] = useState([]);
  const [cylindersMap, setCylindersMap] = useState({}); 
  const [loading, setLoading] = useState(false);

  // Filtering and Sorting States
  const [customerFilter, setCustomerFilter] = useState("all");
  const [gasFilter, setGasFilter] = useState("all");
  const [sortBy, setSortBy] = useState("date_desc");

  /* ================= FETCH CUSTOMERS & CYLINDERS ================= */

  useEffect(() => {
    const fetchData = async () => {
      const custSnapshot = await getDocs(collection(db, "customers"));
      setCustomers(
        custSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );

      const cylSnapshot = await getDocs(collection(db, "cylinders"));
      const map = {};
      cylSnapshot.docs.forEach(doc => {
        map[doc.id] = doc.data();
      });
      setCylindersMap(map);
    };

    fetchData();
  }, []);

  /* ================= HELPERS ================= */

  const getCustomerName = (customerId) => {
    const customer = customers.find((c) => c.id === customerId);
    return customer ? customer.name : "Unknown";
  };

  const getGasBadgeStyle = (gas) => {
    const styles = {
      Oxygen: "bg-blue-50 text-blue-700 border-blue-200",
      Nitrogen: "bg-indigo-50 text-indigo-700 border-indigo-200",
      Argon: "bg-sky-50 text-sky-700 border-sky-200",
      CO2: "bg-emerald-50 text-emerald-700 border-emerald-200",
      DA: "bg-amber-50 text-amber-700 border-amber-200",
    };
    return styles[gas] || "bg-gray-50 text-gray-700 border-gray-200";
  };

  /* ================= FETCH SUMMARY ================= */

  const fetchSummary = async () => {
    if (!fromDate || !toDate) {
      alert("Select both dates");
      return;
    }

    setLoading(true);

    try {
      const q = query(
        collection(db, "deliveryChallans"),
        where("dcDate", ">=", fromDate),
        where("dcDate", "<=", toDate)
      );

      const snapshot = await getDocs(q);

      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setResults(data);
    } catch (error) {
      console.error("Error fetching summary:", error);
      alert("Failed to load report. Please try again.");
    }

    setLoading(false);
  };

  /* ================= PROCESS FILTERS & SORTING ================= */

  let processedResults = results.filter((dc) => {
    if (customerFilter !== "all" && dc.customerId !== customerFilter) return false;
    return true;
  });

  processedResults = processedResults.map((dc) => {
    let fullCylinders = [];
    let emptyCylinders = [];

    // Map the IDs back to the actual cylinder objects
    const mappedFull = (dc.fullCylinderIds || []).map(id => ({
      id,
      serialNumber: cylindersMap[id]?.serialNumber || "Unknown",
      gasType: cylindersMap[id]?.gasType || "Unknown"
    }));

    const mappedEmpty = (dc.emptyCylinderIds || []).map(id => ({
      id,
      serialNumber: cylindersMap[id]?.serialNumber || "Unknown",
      gasType: cylindersMap[id]?.gasType || "Unknown"
    }));

    if (gasFilter === "all") {
      fullCylinders = mappedFull;
      emptyCylinders = mappedEmpty;
    } else {
      fullCylinders = mappedFull.filter(c => c.gasType === gasFilter);
      emptyCylinders = mappedEmpty.filter(c => c.gasType === gasFilter);
    }

    return {
      ...dc,
      displayFull: fullCylinders,
      displayEmpty: emptyCylinders,
      displayFullCount: fullCylinders.length,
      displayEmptyCount: emptyCylinders.length,
    };
  });

  // Remove DCs that have 0 relevant cylinders
  if (gasFilter !== "all") {
    processedResults = processedResults.filter(dc => dc.displayFullCount > 0 || dc.displayEmptyCount > 0);
  }

  // Apply Sorting
  processedResults.sort((a, b) => {
    if (sortBy === "date_desc") return new Date(b.dcDate) - new Date(a.dcDate);
    if (sortBy === "date_asc") return new Date(a.dcDate) - new Date(b.dcDate);
    if (sortBy === "dc_asc") return a.dcNumber.localeCompare(b.dcNumber, undefined, { numeric: true });
    if (sortBy === "dc_desc") return b.dcNumber.localeCompare(a.dcNumber, undefined, { numeric: true });
    return 0;
  });

  /* ================= TOTALS ================= */

  const totalFull = processedResults.reduce((sum, dc) => sum + dc.displayFullCount, 0);
  const totalEmpty = processedResults.reduce((sum, dc) => sum + dc.displayEmptyCount, 0);

  /* ================= DOWNLOAD CSV ================= */

  const downloadCSV = () => {
    if (processedResults.length === 0) {
      alert("No data to download");
      return;
    }

    let csv = `Report Period:,${fromDate} to ${toDate}\n`;
    if (customerFilter !== "all") csv += `Filtered Customer:,${getCustomerName(customerFilter)}\n`;
    if (gasFilter !== "all") csv += `Filtered Gas:,${gasFilter}\n`;
    
    // Updated CSV headers to include the detailed lists
    csv += "\nDC Number,Date,Customer,Total Full,Total Empty,Full Cylinders Details,Empty Cylinders Details\n";

    processedResults.forEach((dc) => {
      // Format the cylinder lists nicely for Excel
      const fullDetails = dc.displayFull.map(c => `${c.serialNumber} (${c.gasType})`).join(" | ") || "None";
      const emptyDetails = dc.displayEmpty.map(c => `${c.serialNumber} (${c.gasType})`).join(" | ") || "None";

      csv += `"${dc.dcNumber}","${dc.dcDate}","${getCustomerName(dc.customerId)}",${dc.displayFullCount},${dc.displayEmptyCount},"${fullDetails}","${emptyDetails}"\n`;
    });

    csv += `\nTOTAL,, ,${totalFull},${totalEmpty},,`;

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `Detailed_Delivery_Summary_${fromDate}_to_${toDate}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[100%] mx-auto space-y-6 font-sans pb-10 px-4">
      
      {/* HEADER */}
      <div className="border-b border-gray-200/80 pb-5 max-w-7xl mx-auto">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shadow-sm">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          Delivery Summary
        </h1>
        <p className="text-gray-500 mt-2 text-sm font-medium ml-13">
          Generate reports, track delivery challans, and filter by customer or gas type.
        </p>
      </div>

      {/* FILTER & CONTROL PANEL */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden max-w-7xl mx-auto">
        <div className="absolute top-0 left-0 w-2 h-full bg-purple-500"></div>
        
        <h2 className="text-sm font-bold text-gray-800 mb-4 uppercase tracking-wider flex items-center gap-2">
          <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          Step 1: Select Date Range
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end mb-6">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Start Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all text-gray-700"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">End Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all text-gray-700"
            />
          </div>

          <div className="md:col-span-2">
            <button
              onClick={fetchSummary}
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-bold p-2.5 rounded-xl transition-all shadow-sm focus:ring-4 focus:ring-purple-100 flex justify-center items-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  Generate Report
                </>
              )}
            </button>
          </div>
        </div>

        {/* STEP 2: DYNAMIC FILTERS */}
        {results.length > 0 && (
          <>
            <div className="border-t border-gray-100 pt-6 mt-2">
              <div className="flex flex-col md:flex-row gap-4 items-end">
                <div className="space-y-1.5 flex-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Filter by Customer</label>
                  <select
                    value={customerFilter}
                    onChange={(e) => setCustomerFilter(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all text-gray-700"
                  >
                    <option value="all">All Customers</option>
                    {customers.map((cust) => (
                      <option key={cust.id} value={cust.id}>{cust.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5 flex-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Filter by Gas</label>
                  <select
                    value={gasFilter}
                    onChange={(e) => setGasFilter(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all text-gray-700"
                  >
                    <option value="all">All Gases</option>
                    <option value="Oxygen">Oxygen</option>
                    <option value="Nitrogen">Nitrogen</option>
                    <option value="Argon">Argon</option>
                    <option value="CO2">CO2</option>
                    <option value="DA">DA</option>
                  </select>
                </div>

                <div className="space-y-1.5 flex-1">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Sort Results</label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none transition-all text-gray-700"
                  >
                    <option value="date_desc">Date (Newest First)</option>
                    <option value="date_asc">Date (Oldest First)</option>
                    <option value="dc_asc">DC Number (A-Z)</option>
                    <option value="dc_desc">DC Number (Z-A)</option>
                  </select>
                </div>

                <div className="flex-1 md:max-w-[180px]">
                  <button
                    onClick={downloadCSV}
                    disabled={processedResults.length === 0}
                    className="w-full font-semibold p-2.5 rounded-xl transition-all shadow-sm flex justify-center items-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white focus:ring-4 focus:ring-emerald-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Export CSV
                  </button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* QUICK STATS */}
      {processedResults.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 max-w-7xl mx-auto">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2-2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-0.5">Filtered Challans</p>
              <p className="text-2xl font-extrabold text-gray-900 leading-none">{processedResults.length}</p>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-0.5">Total Full Given</p>
              <p className="text-2xl font-extrabold text-emerald-600 leading-none">
                {totalFull} {gasFilter !== "all" && <span className="text-sm font-semibold text-gray-400">({gasFilter})</span>}
              </p>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-0.5">Total Empty Taken</p>
              <p className="text-2xl font-extrabold text-purple-600 leading-none">
                {totalEmpty} {gasFilter !== "all" && <span className="text-sm font-semibold text-gray-400">({gasFilter})</span>}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* EXTENDED RESULTS TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden w-full">
        <div className="overflow-x-auto custom-scrollbar pb-4">
          {/* Using min-w-max so the text doesn't squish when cylinders are listed */}
          <table className="w-full text-left border-collapse min-w-max whitespace-nowrap">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider sticky left-0 bg-gray-50/95 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">DC Number</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Customer</th>
                <th className="px-4 py-3 text-xs font-bold text-emerald-600 uppercase tracking-wider border-l border-gray-200 bg-emerald-50/30">
                  Full Cylinders Given
                </th>
                <th className="px-4 py-3 text-xs font-bold text-purple-600 uppercase tracking-wider border-l border-gray-200 bg-purple-50/30">
                  Empty Cylinders Taken
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {processedResults.map((dc) => (
                <tr key={dc.id} className="hover:bg-gray-50/50 transition-colors">
                  
                  <td className="px-4 py-3 font-bold text-gray-900 sticky left-0 bg-white shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] z-10">
                    {dc.dcNumber}
                  </td>
                  
                  <td className="px-4 py-3 text-gray-600 font-medium">{dc.dcDate}</td>
                  
                  <td className="px-4 py-3 font-semibold text-blue-600">
                    {getCustomerName(dc.customerId)}
                  </td>
                  
                  {/* FULL GIVEN DETAILS */}
                  <td className="px-4 py-3 border-l border-gray-100 bg-emerald-50/10">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-100 text-emerald-800 font-bold text-xs shrink-0">
                        {dc.displayFullCount}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {dc.displayFull.length > 0 ? dc.displayFull.map(c => (
                          <span key={c.id} className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${getGasBadgeStyle(c.gasType)}`}>
                            {c.serialNumber} <span className="font-normal opacity-70 ml-1">({c.gasType.charAt(0)})</span>
                          </span>
                        )) : <span className="text-xs text-gray-400 italic">None</span>}
                      </div>
                    </div>
                  </td>

                  {/* EMPTY TAKEN DETAILS */}
                  <td className="px-4 py-3 border-l border-gray-100 bg-purple-50/10">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-purple-100 text-purple-800 font-bold text-xs shrink-0">
                        {dc.displayEmptyCount}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {dc.displayEmpty.length > 0 ? dc.displayEmpty.map(c => (
                          <span key={c.id} className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${getGasBadgeStyle(c.gasType)}`}>
                            {c.serialNumber} <span className="font-normal opacity-70 ml-1">({c.gasType.charAt(0)})</span>
                          </span>
                        )) : <span className="text-xs text-gray-400 italic">None</span>}
                      </div>
                    </div>
                  </td>

                </tr>
              ))}

              {/* TOTALS ROW */}
              {processedResults.length > 0 && (
                <tr className="bg-gray-50 border-t-2 border-gray-200">
                  <td className="px-4 py-4 font-extrabold text-gray-900 uppercase tracking-wide sticky left-0 bg-gray-50 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] z-10">TOTAL</td>
                  <td></td>
                  <td></td>
                  <td className="px-4 py-4 border-l border-gray-200 bg-emerald-50/30">
                    <span className="font-extrabold text-emerald-700 text-lg flex items-center gap-2">
                      {totalFull} <span className="text-xs text-emerald-600 font-bold uppercase tracking-wider">Cylinders</span>
                    </span>
                  </td>
                  <td className="px-4 py-4 border-l border-gray-200 bg-purple-50/30">
                    <span className="font-extrabold text-purple-700 text-lg flex items-center gap-2">
                      {totalEmpty} <span className="text-xs text-purple-600 font-bold uppercase tracking-wider">Cylinders</span>
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* EMPTY STATE */}
          {results.length === 0 ? (
            <div className="p-16 text-center">
              <div className="flex flex-col items-center justify-center text-gray-400 space-y-3">
                <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-lg font-medium text-gray-500">No data generated</p>
                <p className="text-sm">Select a date range and click "Generate Report" to view delivery summaries.</p>
              </div>
            </div>
          ) : processedResults.length === 0 ? (
            <div className="p-16 text-center">
               <p className="text-lg font-medium text-gray-500">No results match your filters</p>
               <p className="text-sm text-gray-400 mt-1">Try changing the Customer or Gas Type selection.</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default Summary;