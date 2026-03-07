import { BrowserRouter, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Cylinders from "./pages/Cylinders";
import Customers from "./pages/Customers";
import Filling from "./pages/Filling";

import DeliveryChallan from "./pages/DeliveryChallan";
import OpeningBalance from "./pages/OpeningBalance";
import CustomerDetails from "./pages/CustomerDetails"; // ✅ THIS WAS MISSING
import Summary from "./pages/Summary";
import OverdueCylinders from "./pages/OverdueCylinders";
import CylinderDetails from "./pages/CylinderDetails";


function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Login />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Layout><Dashboard /></Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/cylinders"
          element={
            <ProtectedRoute>
              <Layout><Cylinders /></Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/customers"
          element={
            <ProtectedRoute>
              <Layout><Customers /></Layout>
            </ProtectedRoute>
          }
        />

        {/* ✅ Customer Details Route (CORRECT PLACE) */}
        <Route
          path="/customers/:id"
          element={
            <ProtectedRoute>
              <CustomerDetails />
            </ProtectedRoute>
          }
        />

        <Route
          path="/filling"
          element={
            <ProtectedRoute>
              <Layout><Filling /></Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/delivery-challan"
          element={
            <ProtectedRoute>
              <Layout><DeliveryChallan /></Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/opening-balance"
          element={
            <ProtectedRoute>
              <Layout><OpeningBalance /></Layout>
            </ProtectedRoute>
          }
        />

        <Route
  path="/summary"
  element={
    <ProtectedRoute>
      <Layout>
        <Summary />
      </Layout>
    </ProtectedRoute>
  }
/>

<Route
  path="/overdue"
  element={
    <ProtectedRoute>
      <Layout>
        <OverdueCylinders />
      </Layout>
    </ProtectedRoute>
  }
/>
<Route
  path="/cylinders/:id"
  element={
    <ProtectedRoute>
      <Layout>
        <CylinderDetails />
      </Layout>
    </ProtectedRoute>
  }
/>

      </Routes>
    </BrowserRouter>

    
  );
}

export default App;