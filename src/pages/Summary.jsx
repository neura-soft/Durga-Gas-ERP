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
  const [loading, setLoading] = useState(false);

  /* ================= FETCH CUSTOMERS ================= */

  useEffect(() => {
    const fetchCustomers = async () => {
      const snapshot = await getDocs(collection(db, "customers"));
      setCustomers(
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    };

    fetchCustomers();
  }, []);

  /* ================= GET CUSTOMER NAME ================= */

  const getCustomerName = (customerId) => {
    const customer = customers.find((c) => c.id === customerId);
    return customer ? customer.name : "Unknown";
  };

  /* ================= FETCH SUMMARY ================= */

  const fetchSummary = async () => {
    if (!fromDate || !toDate) {
      alert("Select both dates");
      return;
    }

    setLoading(true);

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
    setLoading(false);
  };

  /* ================= TOTALS ================= */

  const totalFull = results.reduce(
    (sum, dc) => sum + (dc.fullCylinderIds?.length || 0),
    0
  );

  const totalEmpty = results.reduce(
    (sum, dc) => sum + (dc.emptyCylinderIds?.length || 0),
    0
  );

  /* ================= DOWNLOAD CSV ================= */

  const downloadCSV = () => {
    if (results.length === 0) {
      alert("No data to download");
      return;
    }

    let csv =
      "DC Number,Date,Customer,Full Given,Empty Taken\n";

    results.forEach((dc) => {
      csv += `${dc.dcNumber},${dc.dcDate},${getCustomerName(
        dc.customerId
      )},${dc.fullCylinderIds?.length || 0},${
        dc.emptyCylinderIds?.length || 0
      }\n`;
    });

    csv += `\nTOTAL,, ,${totalFull},${totalEmpty}`;

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `Summary_${fromDate}_to_${toDate}.csv`;
    a.click();
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans pb-10">
      
      {/* HEADER */}
      <div className="border-b border-gray-200/80 pb-5">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shadow-sm">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          </div>
          Delivery Summary
        </h1>
        <p className="text-gray-500 mt-2 text-sm font-medium ml-13">
          Generate reports and track delivery challans over a specific period.
        </p>
      </div>

      {/* FILTER & CONTROL PANEL */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden">
        {/* Accent strip */}
        <div className="absolute top-0 left-0 w-2 h-full bg-purple-500"></div>
        
        <h2 className="text-sm font-bold text-gray-800 mb-4 uppercase tracking-wider flex items-center gap-2">
          <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          Report Parameters
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Start Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all text-gray-700"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">End Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all text-gray-700"
            />
          </div>

          <div>
            <button
              onClick={fetchSummary}
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700 active:bg-purple-800 text-white font-semibold p-2.5 rounded-xl transition-all shadow-sm hover:shadow focus:ring-4 focus:ring-purple-100 flex justify-center items-center gap-2"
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

          <div>
            <button
              onClick={downloadCSV}
              disabled={results.length === 0}
              className={`w-full font-semibold p-2.5 rounded-xl transition-all shadow-sm flex justify-center items-center gap-2 ${
                results.length > 0 
                  ? "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white hover:shadow focus:ring-4 focus:ring-emerald-100" 
                  : "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Export to CSV
            </button>
          </div>
        </div>
      </div>

      {/* QUICK STATS (Visible only when results exist) */}
      {results.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-0.5">Total Challans</p>
              <p className="text-2xl font-extrabold text-gray-900 leading-none">{results.length}</p>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-0.5">Total Full Given</p>
              <p className="text-2xl font-extrabold text-emerald-600 leading-none">{totalFull}</p>
            </div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-0.5">Total Empty Taken</p>
              <p className="text-2xl font-extrabold text-purple-600 leading-none">{totalEmpty}</p>
            </div>
          </div>
        </div>
      )}

      {/* RESULTS TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DC Number</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Customer</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Full Given</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Empty Taken</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {results.map((dc) => (
                <tr key={dc.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="p-4 font-bold text-gray-900">{dc.dcNumber}</td>
                  <td className="p-4 text-gray-600 font-medium">{dc.dcDate}</td>
                  <td className="p-4 font-semibold text-blue-600">
                    {getCustomerName(dc.customerId)}
                  </td>
                  <td className="p-4 text-center">
                    <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 font-bold text-sm border border-emerald-100 min-w-[2rem]">
                      {dc.fullCylinderIds?.length || 0}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-purple-50 text-purple-700 font-bold text-sm border border-purple-100 min-w-[2rem]">
                      {dc.emptyCylinderIds?.length || 0}
                    </span>
                  </td>
                </tr>
              ))}

              {/* TOTALS ROW */}
              {results.length > 0 && (
                <tr className="bg-gray-50 border-t-2 border-gray-200">
                  <td className="p-4 font-extrabold text-gray-900 uppercase tracking-wide">TOTAL</td>
                  <td></td>
                  <td></td>
                  <td className="p-4 text-center font-extrabold text-emerald-700 text-lg">{totalFull}</td>
                  <td className="p-4 text-center font-extrabold text-purple-700 text-lg">{totalEmpty}</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* EMPTY STATE */}
          {results.length === 0 && (
            <div className="p-16 text-center">
              <div className="flex flex-col items-center justify-center text-gray-400 space-y-3">
                <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-lg font-medium text-gray-500">No data generated</p>
                <p className="text-sm">Select a date range and click "Generate Report" to view delivery summaries.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Summary;