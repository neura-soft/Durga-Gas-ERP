import { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, getDocs } from "firebase/firestore";

function Dashboard() {
  const [stats, setStats] = useState({
    total: 0,
    filled: 0,
    empty: 0,
    atCustomer: 0,
    customers: 0,
    overdue: 0,
    dueSoon: 0,
  });

  const fetchStats = async () => {
    const cylindersSnap = await getDocs(collection(db, "cylinders"));
    const customersSnap = await getDocs(collection(db, "customers"));

    let total = cylindersSnap.size;
    let filled = 0;
    let empty = 0;
    let atCustomer = 0;
    let overdue = 0;
    let dueSoon = 0;

    const today = new Date();
    const thirtyDays = new Date();
    thirtyDays.setDate(today.getDate() + 30);

    cylindersSnap.forEach((doc) => {
      const data = doc.data();

      if (data.status === "filled") filled++;
      if (data.status === "empty") empty++;
      if (data.status === "at_customer") atCustomer++;

      if (data.hydroTestDue) {
        const hydroDate = new Date(data.hydroTestDue);
        if (hydroDate < today) overdue++;
        else if (hydroDate <= thirtyDays) dueSoon++;
      }
    });

    setStats({
      total,
      filled,
      empty,
      atCustomer,
      customers: customersSnap.size,
      overdue,
      dueSoon,
    });
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8 bg-gray-50/50 min-h-screen font-sans">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 pb-6 border-b border-gray-200/80">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-gray-500 mt-2 text-sm sm:text-base font-medium">
            Monitor your industrial gas operations in real time
          </p>
        </div>

        <button
          onClick={fetchStats}
          className="group flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 transition-all text-white px-5 py-2.5 rounded-xl w-full sm:w-auto font-semibold shadow-sm hover:shadow focus:ring-4 focus:ring-blue-100"
        >
          <svg className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh Data
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        <StatCard title="Total Cylinders" value={stats.total} color="blue" />
        <StatCard title="Filled" value={stats.filled} color="green" />
        <StatCard title="Empty" value={stats.empty} color="yellow" />
        <StatCard title="At Customer" value={stats.atCustomer} color="purple" />
        <StatCard title="Customers" value={stats.customers} color="red" />
      </div>

      {/* Alerts Section */}
      <div className="pt-4">
        <h2 className="text-xl font-bold text-gray-800 mb-5 flex items-center gap-2">
          <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          Attention Required
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <AlertCard 
            title="Overdue Hydro Tests" 
            value={stats.overdue} 
            bg="bg-rose-50" 
            border="border-rose-500" 
            text="text-rose-700" 
          />
          <AlertCard 
            title="Hydro Tests Due Soon" 
            value={stats.dueSoon} 
            bg="bg-amber-50" 
            border="border-amber-500" 
            text="text-amber-700" 
          />
        </div>
      </div>

    </div>
  );
}

function StatCard({ title, value, color }) {
  const styles = {
    blue: { bg: "bg-blue-500", text: "text-blue-600", light: "bg-blue-50", border: "border-blue-100" },
    green: { bg: "bg-emerald-500", text: "text-emerald-600", light: "bg-emerald-50", border: "border-emerald-100" },
    yellow: { bg: "bg-amber-500", text: "text-amber-600", light: "bg-amber-50", border: "border-amber-100" },
    purple: { bg: "bg-indigo-500", text: "text-indigo-600", light: "bg-indigo-50", border: "border-indigo-100" },
    red: { bg: "bg-rose-500", text: "text-rose-600", light: "bg-rose-50", border: "border-rose-100" },
  };

  const theme = styles[color] || styles.blue;

  return (
    <div className={`bg-white rounded-2xl p-6 relative overflow-hidden shadow-sm border ${theme.border} hover:shadow-md transition-shadow duration-300 group`}>
      {/* Background decoration */}
      <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-20 ${theme.bg} group-hover:scale-110 transition-transform duration-500`}></div>
      
      <div className="relative z-10">
        <h2 className="text-gray-500 text-sm font-semibold tracking-wide uppercase">{title}</h2>
        <div className="flex items-baseline gap-2 mt-2">
          <p className={`text-4xl font-extrabold ${theme.text}`}>
            {value}
          </p>
        </div>
      </div>

      {/* Bottom accent bar */}
      <div className={`absolute bottom-0 left-0 right-0 h-1.5 ${theme.bg} opacity-80`}></div>
    </div>
  );
}

function AlertCard({ title, value, bg, border, text }) {
  return (
    <div className={`${bg} border-l-[6px] ${border} p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex items-center justify-between`}>
      <div className="z-10">
        <h2 className={`text-sm sm:text-base font-bold uppercase tracking-wider ${text} opacity-80`}>
          {title}
        </h2>
        <p className={`text-4xl sm:text-5xl font-extrabold mt-2 ${text}`}>
          {value}
        </p>
      </div>
      
      {/* Decorative Icon */}
      <div className={`${text} opacity-10 mr-4`}>
        <svg className="w-20 h-20" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
      </div>
    </div>
  );
}

export default Dashboard;