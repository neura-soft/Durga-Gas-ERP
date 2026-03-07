import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  onSnapshot,
} from "firebase/firestore";

function OverdueCylinders() {
  const [days, setDays] = useState(30);
  const [cylinders, setCylinders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [challans, setChallans] = useState([]);
  const [results, setResults] = useState([]);

  /* ================= FETCH DATA ================= */

  useEffect(() => {
    const unsub1 = onSnapshot(collection(db, "cylinders"), (snap) => {
      setCylinders(
        snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    });

    const unsub2 = onSnapshot(collection(db, "customers"), (snap) => {
      setCustomers(
        snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    });

    const unsub3 = onSnapshot(collection(db, "deliveryChallans"), (snap) => {
      setChallans(
        snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    });

    return () => {
      unsub1();
      unsub2();
      unsub3();
    };
  }, []);

  /* ================= GENERATE ================= */

  const generateReport = () => {
    const today = new Date();

    const overdue = [];

    cylinders.forEach((cyl) => {
      if (cyl.status === "at_customer") {

        // Find latest DC where this cylinder was given
        const dc = challans
          .filter((d) =>
            d.fullCylinderIds?.includes(cyl.id)
          )
          .sort((a, b) => new Date(b.dcDate) - new Date(a.dcDate))[0];

        if (!dc) return;

        const dcDate = new Date(dc.dcDate);
        const diffTime = today - dcDate;
        const diffDays = diffTime / (1000 * 60 * 60 * 24);

        if (diffDays >= days) {
          const customer = customers.find(
            (c) => c.id === cyl.currentCustomerId
          );

          overdue.push({
            ...cyl,
            customerName: customer?.name || "Unknown",
            dcNumber: dc.dcNumber,
            dcDate: dc.dcDate,
            daysWithCustomer: Math.floor(diffDays),
          });
        }
      }
    });

    setResults(overdue);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 font-sans pb-10">
      
      {/* HEADER */}
      <div className="border-b border-gray-200/80 pb-5">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shadow-sm">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          Overdue Cylinders
        </h1>
        <p className="text-gray-500 mt-2 text-sm font-medium ml-13">
          Identify and track cylinders that have been with customers beyond the allowed holding period.
        </p>
      </div>

      {/* FILTER PANEL */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden">
        {/* Accent strip */}
        <div className="absolute top-0 left-0 w-2 h-full bg-rose-500"></div>

        <h2 className="text-sm font-bold text-gray-800 mb-4 uppercase tracking-wider flex items-center gap-2">
          <svg className="w-4 h-4 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
          Alert Threshold
        </h2>

        <div className="flex flex-col sm:flex-row items-end gap-4">
          <div className="space-y-1.5 w-full sm:w-auto">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Holding Period</label>
            <div className="relative">
              <input
                type="number"
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                min="1"
                className="w-full sm:w-40 bg-gray-50 border border-gray-200 py-2.5 pl-4 pr-12 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none transition-all text-gray-700 font-bold text-lg"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">Days</span>
            </div>
          </div>

          <div className="w-full sm:w-auto">
            <button
              onClick={generateReport}
              className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-semibold px-6 py-3 rounded-xl transition-all shadow-sm hover:shadow focus:ring-4 focus:ring-rose-100 flex justify-center items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              Find Overdue
            </button>
          </div>
        </div>
      </div>

      {/* RESULTS TABLE */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        
        {/* Table Header Area */}
        <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            Results
          </h2>
          {results.length > 0 && (
            <span className="bg-rose-100 text-rose-700 px-3 py-1 rounded-lg text-sm font-bold border border-rose-200">
              {results.length} Overdue Found
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Serial Number</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Gas Type</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Customer Name</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">DC Details</th>
                <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Time With Customer</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {results.map((cyl) => (
                <tr key={cyl.id} className="hover:bg-rose-50/30 transition-colors group">
                  <td className="p-4 font-bold text-gray-900">
                    {cyl.serialNumber}
                  </td>
                  <td className="p-4">
                    <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider border border-gray-200">
                      {cyl.gasType}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-gray-800">
                    {cyl.customerName}
                  </td>
                  <td className="p-4">
                    <div>
                      <p className="font-bold text-gray-800">{cyl.dcNumber}</p>
                      <p className="text-xs text-gray-500 mt-0.5 font-medium">{cyl.dcDate}</p>
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 px-3 py-1.5 rounded-lg border border-rose-100">
                      <svg className="w-4 h-4 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      <span className="font-extrabold">{cyl.daysWithCustomer} Days</span>
                    </div>
                  </td>
                </tr>
              ))}

              {results.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-16 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400 space-y-3">
                      <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mb-2">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <p className="text-lg font-bold text-gray-700">All clear!</p>
                      <p className="text-sm">No cylinders are currently overdue based on the {days}-day threshold.</p>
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

export default OverdueCylinders;