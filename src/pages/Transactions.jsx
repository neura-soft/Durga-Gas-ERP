import { useEffect, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  writeBatch,
  getDoc,
} from "firebase/firestore";

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [customers, setCustomers] = useState({});

  const fetchData = async () => {
    const transactionSnap = await getDocs(collection(db, "transactions"));
    const customerSnap = await getDocs(collection(db, "customers"));

    const customerMap = {};
    customerSnap.forEach((doc) => {
      customerMap[doc.id] = doc.data().name;
    });

    const transactionList = transactionSnap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    setCustomers(customerMap);
    setTransactions(transactionList);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getTypeBadge = (type) => {
    const styles = {
      filling: "bg-blue-100 text-blue-700",
      dispatch: "bg-green-100 text-green-700",
      return: "bg-purple-100 text-purple-700",
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[type]}`}>
        {type?.toUpperCase()}
      </span>
    );
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "-";
    return new Date(timestamp.seconds * 1000).toLocaleString();
  };

  /* ================= DELETE TRANSACTION SAFELY ================= */

  const handleDelete = async (txn) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this transaction?"
    );
    if (!confirmDelete) return;

    const batch = writeBatch(db);

    // Revert cylinder statuses based on type
    for (const cylId of txn.cylinderIds || []) {
      const cylRef = doc(db, "cylinders", cylId);
      const cylSnap = await getDoc(cylRef);

      if (!cylSnap.exists()) continue;

      if (txn.type === "dispatch") {
        // Revert dispatch → make cylinder filled again
        batch.update(cylRef, {
          status: "filled",
          currentCustomerId: null,
        });
      }

      if (txn.type === "return") {
        // Revert return → give cylinder back to customer
        batch.update(cylRef, {
          status: "at_customer",
          currentCustomerId: txn.customerId,
        });
      }

      if (txn.type === "filling") {
        // Revert filling → make empty
        batch.update(cylRef, {
          status: "empty",
        });
      }
    }

    await batch.commit();

    // Delete transaction document
    await deleteDoc(doc(db, "transactions", txn.id));

    // Refresh UI
    setTransactions((prev) => prev.filter((t) => t.id !== txn.id));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Transaction History</h1>

      {/* ================= MOBILE VIEW ================= */}
      <div className="space-y-4 md:hidden">
        {transactions.map((txn) => (
          <div key={txn.id} className="bg-white p-4 rounded-xl shadow">
            <div className="flex justify-between items-center">
              {getTypeBadge(txn.type)}
              <span className="text-xs text-gray-500">
                {formatDate(txn.createdAt)}
              </span>
            </div>

            <p className="mt-2 text-sm">
              <span className="font-semibold">Customer:</span>{" "}
              {txn.customerId
                ? customers[txn.customerId] || "Unknown"
                : "-"}
            </p>

            <p className="text-sm">
              <span className="font-semibold">Cylinders:</span>{" "}
              {txn.cylinderIds?.length || 0}
            </p>

            <button
              onClick={() => handleDelete(txn)}
              className="mt-3 w-full bg-red-500 hover:bg-red-600 text-white py-2 rounded-lg text-sm"
            >
              Delete
            </button>
          </div>
        ))}

        {transactions.length === 0 && (
          <div className="text-center text-gray-500 p-6">
            No transactions found
          </div>
        )}
      </div>

      {/* ================= DESKTOP VIEW ================= */}
      <div className="hidden md:block bg-white rounded-xl shadow-md overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-100 text-gray-600 text-sm uppercase">
            <tr>
              <th className="p-4">Type</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Cylinders</th>
              <th className="p-4">Date</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>

          <tbody>
            {transactions.map((txn) => (
              <tr key={txn.id} className="border-t hover:bg-gray-50 transition">
                <td className="p-4">{getTypeBadge(txn.type)}</td>
                <td className="p-4">
                  {txn.customerId
                    ? customers[txn.customerId] || "Unknown"
                    : "-"}
                </td>
                <td className="p-4">
                  {txn.cylinderIds?.length || 0}
                </td>
                <td className="p-4">
                  {formatDate(txn.createdAt)}
                </td>
                <td className="p-4 text-right">
                  <button
                    onClick={() => handleDelete(txn)}
                    className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg text-sm"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}

            {transactions.length === 0 && (
              <tr>
                <td colSpan="5" className="text-center p-6 text-gray-500">
                  No transactions found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Transactions;