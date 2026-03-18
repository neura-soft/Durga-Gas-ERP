import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  onSnapshot,
  deleteDoc,
  doc,
  updateDoc,
} from "firebase/firestore";
import { useNavigate } from "react-router-dom";

function Customers() {
  const [customers, setCustomers] = useState([]);
  const [cylinders, setCylinders] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gstin, setGstin] = useState(""); // NEW STATE FOR GSTIN
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    const unsubCustomers = onSnapshot(
      collection(db, "customers"),
      (snapshot) => {
        setCustomers(
          snapshot.docs
            .map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }))
            .sort((a, b) =>
              a.name.localeCompare(b.name, undefined, {
                sensitivity: "base",
              })
            )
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

  const resetForm = () => {
    setName("");
    setPhone("");
    setGstin("");
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (editingId) {
      await updateDoc(doc(db, "customers", editingId), {
        name,
        phone,
        gstin,
      });
    } else {
      await addDoc(collection(db, "customers"), {
        name,
        phone,
        gstin,
        createdAt: new Date(),
      });
    }

    resetForm();
  };

  const deleteCustomer = async (id) => {
    const customerCylinders = getCustomerCylinders(id);

    if (customerCylinders.length > 0) {
      alert("Cannot delete customer. Cylinders still assigned.");
      return;
    }

    await deleteDoc(doc(db, "customers", id));
  };

  const startEdit = (customer) => {
    setName(customer.name);
    setPhone(customer.phone || "");
    setGstin(customer.gstin || "");
    setEditingId(customer.id);
  };

  const getCustomerCylinders = (customerId) => {
    return cylinders.filter(
      (cyl) =>
        cyl.status === "at_customer" &&
        cyl.currentCustomerId === customerId
    );
  };

  const filteredCustomers = customers.filter((cust) =>
    cust.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans pb-10">
      
      {/* Header */}
      <div className="border-b border-gray-200/80 pb-5">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          Customer Directory
        </h1>
        <p className="text-gray-500 mt-2 text-sm font-medium">
          Manage your client list and track their assigned cylinders.
        </p>
      </div>

      {/* Form Card */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden">
        {/* Accent strip */}
        <div className="absolute top-0 left-0 w-2 h-full bg-blue-500"></div>

        <h2 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
          {editingId ? (
            <>
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit Customer Profile
            </>
          ) : (
            <>
              <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              Add New Customer
            </>
          )}
        </h2>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer Name</label>
            <input
              type="text"
              placeholder="e.g. Acme Industries"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Phone Number</label>
            <input
              type="text"
              placeholder="e.g. +91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">GSTIN (Optional)</label>
            <input
              type="text"
              placeholder="e.g. 29ABCDE1234F1Z5"
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 p-2.5 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
          </div>

          <div className="md:col-span-4 mt-2">
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold p-2.5 rounded-xl transition-all shadow-sm hover:shadow focus:ring-4 focus:ring-blue-100 flex justify-center items-center gap-2"
            >
              {editingId ? "Update Profile" : "Save Customer"}
            </button>
          </div>
        </form>
        {editingId && (
          <button 
            onClick={resetForm}
            className="absolute top-6 right-6 text-sm text-gray-400 hover:text-gray-600 font-medium transition-colors"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="bg-white p-3 rounded-2xl shadow-sm border border-gray-100 relative">
        <svg className="absolute left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          type="text"
          placeholder="Search customers by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
        />
      </div>

      {/* Customer List Container */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        
        {/* DESKTOP TABLE */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50/80 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/3">Customer Info</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/6">Phone</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/6">GSTIN</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider w-1/6">Active Cylinders</th>
                <th className="px-4 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider text-right w-1/6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCustomers.map((customer) => {
                const count = getCustomerCylinders(customer.id).length;

                return (
                  <tr
                    key={customer.id}
                    className="hover:bg-blue-50/30 transition-colors group cursor-pointer"
                    onClick={() => navigate(`/customers/${customer.id}`)}
                  >
                    {/* REDUCED PADDING HERE: px-4 py-2 */}
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shadow-sm shrink-0">
                          {customer.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                            {customer.name}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2 text-gray-600 font-medium text-sm">
                      {customer.phone || (
                        <span className="text-gray-400 italic">N/A</span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-gray-600 font-medium text-sm">
                      {customer.gstin ? (
                        <span className="bg-gray-100 border border-gray-200 px-2 py-1 rounded text-xs">{customer.gstin}</span>
                      ) : (
                        <span className="text-gray-400 italic">N/A</span>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      {count > 0 ? (
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200">
                          {count} Cylinder{count !== 1 ? 's' : ''}
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-gray-100 text-gray-500 font-semibold text-xs border border-gray-200">
                          None
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2 text-right space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(customer);
                        }}
                        className="text-gray-400 hover:text-blue-600 bg-white hover:bg-blue-50 border border-transparent hover:border-blue-100 px-2 py-1 rounded-lg text-sm font-semibold transition-all inline-flex items-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        Edit
                      </button>
                      <button
                        disabled={count > 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteCustomer(customer.id);
                        }}
                        className={`px-2 py-1 rounded-lg text-sm font-semibold transition-all inline-flex items-center gap-1 border border-transparent
                          ${count > 0
                            ? "text-gray-300 cursor-not-allowed opacity-60"
                            : "text-gray-400 hover:text-rose-600 bg-white hover:bg-rose-50 hover:border-rose-100"
                          }`}
                        title={count > 0 ? "Cannot delete while cylinders are assigned" : "Delete customer"}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-12 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400 space-y-3">
                      <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <p className="text-lg font-medium text-gray-500">No customers found</p>
                      <p className="text-sm">Try adjusting your search criteria or add a new customer.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* MOBILE CARDS */}
        <div className="md:hidden divide-y divide-gray-100">
          {filteredCustomers.map((customer) => {
            const count = getCustomerCylinders(customer.id).length;

            return (
              <div
                key={customer.id}
                onClick={() => navigate(`/customers/${customer.id}`)}
                className="p-4 bg-white hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold shrink-0">
                      {customer.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-lg leading-tight">{customer.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{customer.phone || "No phone added"}</p>
                      {customer.gstin && (
                        <p className="text-[10px] font-bold text-gray-400 uppercase mt-0.5">GSTIN: {customer.gstin}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <div>
                    <span className="text-xs text-gray-400 font-bold uppercase tracking-wider block mb-1">Assigned</span>
                    {count > 0 ? (
                      <span className="text-indigo-600 font-bold text-sm">
                        {count} Cylinder{count !== 1 ? 's' : ''}
                      </span>
                    ) : (
                      <span className="text-gray-500 font-medium text-sm">
                        0 Cylinders
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startEdit(customer);
                      }}
                      className="p-2 text-blue-600 bg-blue-50 rounded-lg"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button
                      disabled={count > 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteCustomer(customer.id);
                      }}
                      className={`p-2 rounded-lg ${count > 0 ? "text-gray-300 bg-gray-100" : "text-rose-600 bg-rose-50"}`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredCustomers.length === 0 && (
             <div className="p-8 text-center text-gray-500">
               No customers found.
             </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Customers;