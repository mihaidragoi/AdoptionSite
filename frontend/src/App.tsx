import { Routes, Route } from 'react-router-dom'

import Footer from './components/Footer/Footer.tsx'
import NavBar from './components/NavBar/NavBar.tsx'
import Toaster from './components/Toast/Toast.tsx'
import { AdminRoute, GuestRoute, ProtectedRoute } from './components/RouteGuards.tsx'

import Home from './pages/Home/Home.tsx'
import Login from './pages/Login/Login.tsx'
import Register from './pages/Register/Register.tsx'
import Settings from './pages/Settings/Settings.tsx'
import AdminSettings from './pages/AdminSettings/AdminSettings.tsx'
import AdminUser from './pages/AdminUser/AdminUser.tsx'
import Favourite from './pages/Favourite/Favourite.tsx'
import Cart from './pages/Cart/Cart.tsx'
import Orders from './pages/Orders/Orders.tsx'
import PaymentSuccess from './pages/PaymentSuccess/PaymentSuccess.tsx'
import ViewPets from './pages/ViewPets/ViewPets.tsx'
import ViewPet from './pages/ViewPetDetails/ViewPet.tsx'
import Contact from './pages/Contact/Contact.tsx'
import NotFound from './pages/NotFound/NotFound.tsx'

function App() {
    return (
        <div className='app-shell'>
            <NavBar />
            <Toaster />
            <div className='app-content'>
                <Routes>
                    <Route path='/' element={<Home />} />
                    <Route path='/viewAllPets' element={<ViewPets />} />
                    <Route path='/pets/:id' element={<ViewPet />} />
                    <Route path='/contact' element={<Contact />} />

                    <Route element={<GuestRoute />}>
                        <Route path='/login' element={<Login />} />
                        <Route path='/register' element={<Register />} />
                    </Route>

                    <Route element={<ProtectedRoute />}>
                        <Route path='/settings' element={<Settings />} />
                        <Route path='/favourites' element={<Favourite />} />
                        <Route path='/cart' element={<Cart />} />
                        <Route path='/orders' element={<Orders />} />
                        <Route path='/payment/success' element={<PaymentSuccess />} />
                    </Route>

                    <Route element={<AdminRoute />}>
                        <Route path='/administratorSettings' element={<AdminSettings />} />
                        <Route path='/administratorSettings/users/:id' element={<AdminUser />} />
                    </Route>

                    <Route path='*' element={<NotFound />} />
                </Routes>
            </div>
            <Footer />
        </div>
    )
}

export default App
