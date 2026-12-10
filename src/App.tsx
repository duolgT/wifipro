import Packages from "./pages/Packages";
import Settings from "./pages/Settings";
import Vouchers from "./pages/Vouchers";
import Reports from "./pages/Reports";
import Payments from "./pages/Payments";


import Login from "./pages/Login";
import ProtectedRoute from "./components/auth/ProtectedRoute";

import Routers from "./pages/Routers";
import Subscriptions from "./pages/Subscriptions";
import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/layout/Sidebar";
import Header from "./components/layout/Header";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";

function App() {
  return (
    
      <div className="min-h-screen bg-background md:flex">
        <Sidebar />

        <div className="min-w-0 flex-1">
          <Routes>
           <Route path="/login" element={<Login />} />



            
            <Route
              path="/"
              element={
                <>
                  <Header
                    title="Dashboard Overview"
                    subtitle="Monitor your Wi-Fi business performance."
                  />
                  <main className="p-6">
                    <Dashboard />
                  </main>
                </>
              }
            />

            <Route
              path="/customers"
              element={
                <>
                  <Header
                    title="Customer Management"
                    subtitle="View and manage your hotspot customers."
                  />
                  <main className="p-6">
                    <Customers />
                  </main>
                </>
              }
            />


<Route
  path="/packages"
  element={
    <>
      <Header
        title="Wi-Fi Packages"
        subtitle="Manage hotspot plans and internet pricing."
      />

      <main className="p-6">
        <Packages />
      </main>
    </>
  }
/>

<Route
  path="/subscriptions"
  element={
    <>
      <Header
        title="Subscriptions"
        subtitle="Manage customer internet access and expiry."
      />
      <main className="p-6">
        <Subscriptions />
      </main>
    </>
  }
/>

<Route
  path="/payments"
  element={
    <>
      <Header
        title="Payments & Billing"
        subtitle="Monitor M-Pesa and customer payment activity."
      />

      <main className="p-6">
        <Payments />
      </main>
    </>
  }
/>

<Route
  path="/vouchers"
  element={
    <>
      <Header
        title="Voucher Management"
        subtitle="Generate and manage prepaid Wi-Fi access codes."
      />
      <main className="p-6">
        <Vouchers />
      </main>
    </>
  }
/>


<Route
  path="/routers"
  element={
    <>
      <Header
        title="Network Management"
        subtitle="Monitor routers and active hotspot sessions."
      />

      <main className="p-6">
        <Routers />
      </main>
    </>
  }
/>


<Route
  path="/reports"
  element={
    <>
      <Header
        title="Reports & Analytics"
        subtitle="Analyze revenue, sales, and business performance."
      />

      <main className="p-6">
        <Reports />
      </main>
    </>
  }
/>


<Route
  path="/settings"
  element={
    <>
      <Header
        title="System Settings"
        subtitle="Configure your WiFiPro business preferences."
      />
      <main className="p-6">
        <Settings />
      </main>
    </>
  }
/>





          </Routes>
        </div>
      </div>
    
  );
}

export default App;
