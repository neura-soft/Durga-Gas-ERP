import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  onSnapshot,
  writeBatch,
  doc,
  addDoc,
} from "firebase/firestore";

function Returns() {
  const [customers, setCustomers] = useState([]);
  const [cylinders, setCylinders] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedCylinders, setSelectedCylinders] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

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
        const atCustomer = snapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .filter((cyl) => cyl.status === "at_customer");

        setCylinders(atCustomer);
      }
    );

    return () => {
      unsubCustomers();
      unsubCylinders();
    };
  }, []);

  const toggleCylinder = (id) => {
    if (selectedCylinders.includes(id)) {
      setSelectedCylinders(selectedCylinders.filter((c) => c !== id));
    } else {
      setSelectedCylinders([...selectedCylinders, id]);
    }
  };

  const toggleSelectAll = () => {
    if (selectedCylinders.length === filteredCylinders.length) {
      setSelectedCylinders([]);
    } else {
      setSelectedCylinders(filteredCylinders.map((cyl) => cyl.id));
    }
  };

  const handleReturn = async () => {
    if (!selectedCustomer || selectedCylinders.length === 0) {
      alert("Select customer and cylinders");
      return;
    }

    setLoading(true);

    const batch = writeBatch(db);

    selectedCylinders.forEach((id) => {
      const ref = doc(db, "cylinders", id);
      batch.update(ref, {
        status: "empty",
        currentCustomerId: null,
      });
    });

    await batch.commit();

    await addDoc(collection(db, "transactions"), {
      type: "return",
      customerId: selectedCustomer,
      cylinderIds: selectedCylinders,
      createdAt: new Date(),
    });

    setSelectedCylinders([]);
    setSelectedCustomer("");
    setLoading(false);
  };

  const filteredCylinders = cylinders
    .filter((cyl) =>
      selectedCustomer
        ? cyl.currentCustomerId === selectedCustomer
        : true
    )
    .filter((cyl) =>
      cyl.serialNumber
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold text-gray-800">
        Return Cylinders
      </h1>

      {/* Customer + Action */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <select
          value={selectedCustomer}
          onChange={(e) => {
            setSelectedCustomer(e.target.value);
            setSelectedCylinders([]);
          }}
          className="border p-2 rounded-lg focus:ring-2 focus:ring-blue-500 w-full md:w-1/3"
        >
          <option value="">Select Customer</option>
          {customers.map((cust) => (
            <option key={cust.id} value={cust.id}>
              {cust.name}
            </option>
          ))}
        </select>

        <button
          onClick={handleReturn}
          disabled={loading}
          className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 md:py-2 rounded-lg transition w-full md:w-auto"
        >
          {loading
            ? "Processing..."
            : `Return Selected (${selectedCylinders.length})`}
        </button>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search cylinders..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="border p-2 rounded-lg focus:ring-2 focus:ring-blue-500 w-full md:w-1/3"
      />

      {/* ================= MOBILE VIEW ================= */}
      <div className="space-y-4 md:hidden">
        {filteredCylinders.map((cyl) => (
          <div
            key={cyl.id}
            onClick={() => toggleCylinder(cyl.id)}
            className={`p-4 rounded-xl shadow border cursor-pointer ${
              selectedCylinders.includes(cyl.id)
                ? "border-purple-500 bg-purple-50"
                : "bg-white"
            }`}
          >
            <p className="font-semibold text-lg">
              {cyl.serialNumber}
            </p>
            <p className="text-sm text-gray-500">
              Capacity: {cyl.capacity}
            </p>
            <p className="text-sm text-gray-500">
              Hydro: {cyl.hydroTestDue}
            </p>

            <div className="mt-2 text-sm text-purple-600 font-medium">
              {selectedCylinders.includes(cyl.id)
                ? "Selected"
                : "Tap to select"}
            </div>
          </div>
        ))}

        {filteredCylinders.length === 0 && (
          <div className="text-center text-gray-400 p-6">
            No cylinders found
          </div>
        )}
      </div>

      {/* ================= DESKTOP VIEW (UNCHANGED) ================= */}
      <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-100 text-gray-600 text-sm uppercase">
            <tr>
              <th className="p-4">
                <input
                  type="checkbox"
                  checked={
                    selectedCylinders.length ===
                      filteredCylinders.length &&
                    filteredCylinders.length > 0
                  }
                  onChange={toggleSelectAll}
                />
              </th>
              <th className="p-4">Serial</th>
              <th className="p-4">Capacity</th>
              <th className="p-4">Hydro Due</th>
            </tr>
          </thead>

          <tbody>
            {filteredCylinders.map((cyl) => (
              <tr
                key={cyl.id}
                className="border-t hover:bg-gray-50 transition"
              >
                <td className="p-4">
                  <input
                    type="checkbox"
                    checked={selectedCylinders.includes(cyl.id)}
                    onChange={() => toggleCylinder(cyl.id)}
                  />
                </td>
                <td className="p-4 font-medium">
                  {cyl.serialNumber}
                </td>
                <td className="p-4">{cyl.capacity}</td>
                <td className="p-4">{cyl.hydroTestDue}</td>
              </tr>
            ))}

            {filteredCylinders.length === 0 && (
              <tr>
                <td colSpan="4" className="text-center p-8 text-gray-400">
                  No cylinders found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Returns;