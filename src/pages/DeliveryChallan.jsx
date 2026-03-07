import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  onSnapshot,
  writeBatch,
  doc,
  addDoc,
} from "firebase/firestore";

function DeliveryChallan() {
  const [customers, setCustomers] = useState([]);
  const [cylinders, setCylinders] = useState([]);

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [dcNumber, setDcNumber] = useState("");
  const [vehicleNumber, setVehicleNumber] = useState("");

  const [selectedFull, setSelectedFull] = useState([]);
  const [selectedEmpty, setSelectedEmpty] = useState([]);

  const [loading, setLoading] = useState(false);

  // Real-time data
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

  const toggleFull = (id) => {
    setSelectedFull((prev) =>
      prev.includes(id)
        ? prev.filter((c) => c !== id)
        : [...prev, id]
    );
  };

  const toggleEmpty = (id) => {
    setSelectedEmpty((prev) =>
      prev.includes(id)
        ? prev.filter((c) => c !== id)
        : [...prev, id]
    );
  };

  const handleSubmit = async () => {
    if (!selectedCustomer || !dcNumber) {
      alert("Customer and DC Number required");
      return;
    }

    setLoading(true);

    const batch = writeBatch(db);

    // FULL cylinders → send to customer
    selectedFull.forEach((id) => {
      const ref = doc(db, "cylinders", id);
      batch.update(ref, {
        status: "at_customer",
        currentCustomerId: selectedCustomer,
      });
    });

    // EMPTY cylinders → return to godown
    selectedEmpty.forEach((id) => {
      const ref = doc(db, "cylinders", id);
      batch.update(ref, {
        status: "empty",
        currentCustomerId: null,
      });
    });

    await batch.commit();

    await addDoc(collection(db, "deliveryChallans"), {
      dcNumber,
      customerId: selectedCustomer,
      vehicleNumber,
      fullCylinderIds: selectedFull,
      emptyCylinderIds: selectedEmpty,
      date: new Date(),
      createdAt: new Date(),
    });

    setDcNumber("");
    setVehicleNumber("");
    setSelectedCustomer("");
    setSelectedFull([]);
    setSelectedEmpty([]);
    setLoading(false);
  };

  const fullAvailable = cylinders.filter(
    (c) => c.status === "filled"
  );

  const emptyFromCustomer = cylinders.filter(
    (c) =>
      c.status === "at_customer" &&
      c.currentCustomerId === selectedCustomer
  );

  return (
    <div className="space-y-8">

      <h1 className="text-3xl font-bold">
        Create Delivery Challan
      </h1>

      {/* DC Details */}
      <div className="bg-white p-6 rounded-xl shadow grid grid-cols-1 md:grid-cols-4 gap-4">

        <select
          value={selectedCustomer}
          onChange={(e) => setSelectedCustomer(e.target.value)}
          className="border p-2 rounded-lg"
        >
          <option value="">Select Customer</option>
          {customers.map((cust) => (
            <option key={cust.id} value={cust.id}>
              {cust.name}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="DC Number"
          value={dcNumber}
          onChange={(e) => setDcNumber(e.target.value)}
          className="border p-2 rounded-lg"
        />

        <input
          type="text"
          placeholder="Vehicle Number"
          value={vehicleNumber}
          onChange={(e) =>
            setVehicleNumber(e.target.value.toUpperCase())
          }
          className="border p-2 rounded-lg"
        />

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="bg-blue-600 text-white rounded-lg py-2"
        >
          {loading ? "Processing..." : "Save Challan"}
        </button>

      </div>

      {/* FULL CYLINDERS */}
      <div>
        <h2 className="text-xl font-semibold mb-4">
          Full Cylinders (Send)
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {fullAvailable.map((cyl) => (
            <div
              key={cyl.id}
              onClick={() => toggleFull(cyl.id)}
              className={`p-3 rounded-lg border cursor-pointer text-center ${
                selectedFull.includes(cyl.id)
                  ? "bg-blue-600 text-white"
                  : "bg-white"
              }`}
            >
              {cyl.serialNumber}
            </div>
          ))}
        </div>
      </div>

      {/* EMPTY CYLINDERS */}
      {selectedCustomer && (
        <div>
          <h2 className="text-xl font-semibold mb-4">
            Empty Cylinders (Collect)
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            {emptyFromCustomer.map((cyl) => (
              <div
                key={cyl.id}
                onClick={() => toggleEmpty(cyl.id)}
                className={`p-3 rounded-lg border cursor-pointer text-center ${
                  selectedEmpty.includes(cyl.id)
                    ? "bg-purple-600 text-white"
                    : "bg-white"
                }`}
              >
                {cyl.serialNumber}
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}

export default DeliveryChallan;