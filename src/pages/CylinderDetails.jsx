import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { db } from "../firebase";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";

function CylinderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [cylinder, setCylinder] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [customers, setCustomers] = useState([]);

  /* ================= FETCH CYLINDER ================= */

  useEffect(() => {
    const fetchCylinder = async () => {
      const snap = await getDoc(doc(db, "cylinders", id));
      if (snap.exists()) {
        setCylinder({ id: snap.id, ...snap.data() });
      }
    };

    fetchCylinder();
  }, [id]);

  /* ================= FETCH CUSTOMERS ================= */

  useEffect(() => {
    const unsub = onSnapshot(collection(db, "customers"), (snapshot) => {
      setCustomers(
        snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
      );
    });

    return () => unsub();
  }, []);

  /* ================= FETCH LAST 30 TRANSACTIONS ================= */

  useEffect(() => {
    if (!id) return;

    let fullDeliveries = [];
    let emptyReturns = [];

    // Helper function to merge and sort the two arrays of challans
    const updateTransactions = () => {
      const merged = [...fullDeliveries, ...emptyReturns];
      
      // Sort locally to prevent Firebase missing-index errors
      merged.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA; // Descending order (newest first)
      });

      // Keep only the most recent 30
      setTransactions(merged.slice(0, 30));
    };

    // Query 1: Find all Delivery Challans where this cylinder was given (Full)
    const qFull = query(
      collection(db, "deliveryChallans"),
      where("fullCylinderIds", "array-contains", id)
    );

    const unsubFull = onSnapshot(qFull, (snapshot) => {
      fullDeliveries = snapshot.docs.map((doc) => ({
        id: doc.id,
        type: "delivery", // Label it so the UI shows the right icon
        ...doc.data(),
      }));
      updateTransactions();
    });

    // Query 2: Find all Delivery Challans where this cylinder was taken back (Empty)
    const qEmpty = query(
      collection(db, "deliveryChallans"),
      where("emptyCylinderIds", "array-contains", id)
    );

    const unsubEmpty = onSnapshot(qEmpty, (snapshot) => {
      emptyReturns = snapshot.docs.map((doc) => ({
        id: doc.id,
        type: "return", // Label it so the UI shows the right icon
        ...doc.data(),
      }));
      updateTransactions();
    });

    return () => {
      unsubFull();
      unsubEmpty();
    };
  }, [id]);

  /* ================= HELPERS ================= */

  const getCustomerName = (customerId) => {
    const customer = customers.find((c) => c.id === customerId);
    return customer ? customer.name : "Unknown";
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "-";
    // Handle both Firebase Timestamps and standard dates safely
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric', 
    });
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
        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${selectedStyle}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full mr-2 ${
          status === 'filled' ? 'bg-emerald-500' : 
          status === 'empty' ? 'bg-amber-500' : 
          'bg-indigo-500'
        }`}></span>
        {status?.replace("_", " ")}
      </span>
    );
  };

  if (!cylinder) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="text-gray-500 font-medium animate-pulse">Loading cylinder details...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 font-sans pb-10 px-4">

      {/* HEADER CARD */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden">
        {/* Background accent */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-blue-50 rounded-full blur-3xl opacity-50"></div>

        <button
          onClick={() => navigate("/cylinders")}
          className="inline-flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors text-sm font-semibold mb-6 group relative z-10"
        >
          <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to Inventory
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="bg-blue-100 text-blue-700 p-2 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                </svg>
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
                {cylinder.serialNumber}
              </h1>
            </div>
            <p className="text-gray-500 font-medium md:ml-11">Detailed history and current status</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
              <p className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-1">Gas Type</p>
              <p className="text-gray-800 font-semibold">{cylinder.gasType}</p>
            </div>
            <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2">
              <p className="text-xs text-gray-400 uppercase font-bold tracking-wider mb-1">Status</p>
              <div>{getStatusBadge(cylinder.status)}</div>
            </div>
            {cylinder.status === "at_customer" && (
              <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-2">
                <p className="text-xs text-blue-400 uppercase font-bold tracking-wider mb-1">Current Customer</p>
                <p className="text-blue-800 font-bold">{getCustomerName(cylinder.currentCustomerId)}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TRANSACTION HISTORY */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Recent Activity Log
          </h2>
          <span className="text-sm font-medium text-gray-500 bg-gray-200 px-3 py-1 rounded-full">
            Last 30 records
          </span>
        </div>

        <div className="p-6">
          {transactions.length === 0 ? (
            <div className="text-center py-12 px-4">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-1">No Activity Yet</h3>
              <p className="text-gray-500">There are no transaction records for this cylinder.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((tx) => (
                <div
                  key={`${tx.id}-${tx.type}`}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-gray-100 bg-white hover:bg-gray-50 hover:border-gray-200 transition-all shadow-sm hover:shadow"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 w-full gap-4 sm:gap-6 items-center">
                    
                    {/* Type Column */}
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        tx.type === 'delivery' ? 'bg-indigo-100 text-indigo-600' :
                        tx.type === 'return' ? 'bg-emerald-100 text-emerald-600' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {tx.type === 'delivery' ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
                        ) : tx.type === 'return' ? (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" /></svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-0.5">Action Type</p>
                        <p className="font-semibold text-gray-800 capitalize">
                          {tx.type || "Unknown"} <span className="text-gray-400 text-sm font-normal">({tx.dcNumber})</span>
                        </p>
                      </div>
                    </div>

                    {/* Customer Column */}
                    <div>
                      <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        Customer
                      </p>
                      <p className="font-medium text-gray-800 truncate">{getCustomerName(tx.customerId)}</p>
                    </div>

                    {/* Date Column */}
                    <div className="sm:text-right">
                      <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-0.5 flex items-center sm:justify-end gap-1.5">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        Timestamp
                      </p>
                      <p className="font-medium text-gray-600">{formatDate(tx.createdAt)}</p>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CylinderDetails;