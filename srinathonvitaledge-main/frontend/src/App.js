import React, { useState, useEffect, useContext, createContext } from 'react';
import './App.css';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      verifyToken();
    } else {
      setLoading(false);
    }
  }, [token]);

  const verifyToken = async () => {
    try {
      const response = await axios.get(`${API}/auth/verify`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(response.data.user);
    } catch (error) {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    }
    setLoading(false);
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post(`${API}/auth/login`, {
        email,
        password
      });
      
      const { token: newToken, user: userData } = response.data;
      localStorage.setItem('token', newToken);
      setToken(newToken);
      setUser(userData);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Login failed'
      };
    }
  };

  const register = async (username, email, password) => {
    try {
      const response = await axios.post(`${API}/auth/register`, {
        username,
        email,
        password
      });
      
      const { token: newToken, user: userData } = response.data;
      localStorage.setItem('token', newToken);
      setToken(newToken);
      setUser(userData);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.detail || 'Registration failed'
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      register,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// Innovative Header with glassmorphism
const Header = ({ currentPage, setCurrentPage }) => {
  const { user, logout } = useAuth();

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-purple-600/90 via-blue-600/90 to-cyan-600/90 backdrop-blur-lg border-b border-white/20">
      <div className="container mx-auto px-6 py-4">
        <div className="flex justify-between items-center">
          <div 
            className="flex items-center space-x-3 cursor-pointer group"
            onClick={() => setCurrentPage('dashboard')}
          >
            <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center transform group-hover:scale-110 transition-all duration-300 shadow-lg">
              <span className="text-2xl font-bold text-white">⚡</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Vitaledge</h1>
              <p className="text-xs text-blue-100">Trusted Link Verification</p>
            </div>
          </div>
          
          {user && (
            <nav className="flex items-center space-x-3">
              <NavButton
                active={currentPage === 'dashboard'}
                onClick={() => setCurrentPage('dashboard')}
                icon="🏪"
                text="Marketplace"
              />
              <NavButton
                active={currentPage === 'upload'}
                onClick={() => setCurrentPage('upload')}
                icon="📦"
                text="List Product"
              />
              {user.role === 'admin' && (
                <NavButton
                  active={currentPage === 'admin'}
                  onClick={() => setCurrentPage('admin')}
                  icon="👑"
                  text="Control Hub"
                />
              )}
              
              <div className="flex items-center space-x-3 ml-6 pl-6 border-l border-white/20">
                <div className="flex items-center space-x-2 px-3 py-2 bg-white/10 rounded-lg backdrop-blur-sm">
                  <div className="w-8 h-8 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-white text-sm font-medium">{user.username}</span>
                </div>
                <button
                  onClick={logout}
                  className="px-4 py-2 bg-red-500/80 hover:bg-red-600 text-white rounded-lg backdrop-blur-sm transition-all duration-200 hover:scale-105"
                >
                  Exit
                </button>
              </div>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
};

const NavButton = ({ active, onClick, icon, text }) => (
  <button
    onClick={onClick}
    className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 hover:scale-105 ${
      active 
        ? 'bg-white/20 text-white shadow-lg' 
        : 'bg-white/10 text-blue-100 hover:bg-white/15 hover:text-white'
    }`}
  >
    <span className="text-lg">{icon}</span>
    <span className="font-medium">{text}</span>
  </button>
);

// Futuristic Login Form
const LoginForm = ({ setCurrentPage }) => {
  const { login } = useAuth();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    const result = await login(formData.email, formData.password);

    if (!result.success) {
      setErrors({ general: result.error });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500/30 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl animate-pulse delay-2000"></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-white/20">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <span className="text-3xl">⚡</span>
            </div>
            <h2 className="text-3xl font-bold text-white mb-2">Welcome to Vitaledge</h2>
            <p className="text-blue-200">The Future of Trusted E-commerce</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="relative">
              <label className="block text-sm font-medium text-blue-200 mb-2">
                🔗 Email Address
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent backdrop-blur-sm transition-all duration-200"
                placeholder="Enter your email"
              />
            </div>

            <div className="relative">
              <label className="block text-sm font-medium text-blue-200 mb-2">
                🔐 Password
              </label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent backdrop-blur-sm transition-all duration-200"
                placeholder="Enter your password"
              />
            </div>

            {errors.general && (
              <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-200 text-sm backdrop-blur-sm">
                ⚠️ {errors.general}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-cyan-600 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:opacity-50 transform hover:scale-105 transition-all duration-200 shadow-lg"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Connecting...
                </span>
              ) : '🚀 Launch Dashboard'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-blue-200 text-sm">
              New to the platform?{' '}
              <button
                onClick={() => setCurrentPage('register')}
                className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors duration-200"
              >
                Create Account
              </button>
            </p>
          </div>

          <div className="mt-6 p-4 bg-gradient-to-r from-purple-500/20 to-blue-500/20 rounded-xl border border-purple-500/30 backdrop-blur-sm">
            <p className="text-sm text-purple-200 font-medium text-center">🎮 Demo Access</p>
            <p className="text-xs text-purple-300 text-center mt-1">
              Admin: admin@vitaledge.com / Admin@123
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Advanced Product Grid with Trust Score
const ProductGrid = () => {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = ['All', 'Electronics', 'Fashion', 'Home', 'Books', 'Other'];

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory]);
  
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchProducts();
    }, 500);
    
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory !== 'All') {
        params.append('category', selectedCategory);
      }
      if (searchTerm.trim()) {
        params.append('search', searchTerm.trim());
      }

      const response = await axios.get(`${API}/products?${params}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        timeout: 10000
      });
      setProducts(response.data || []);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="pt-24 px-6">
        <div className="container mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm animate-pulse h-80 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
      <div className="container mx-auto px-6">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-white mb-4 bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            Verified Marketplace
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Every product link is verified for authenticity. Shop with confidence knowing all links lead to trusted retailers.
          </p>
        </div>

        {/* Advanced Search & Filter */}
        <div className="mb-12">
          <div className="max-w-4xl mx-auto bg-white/10 backdrop-blur-xl rounded-2xl p-6 border border-white/20">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-gray-400 text-xl">🔍</span>
                </div>
                <input
                  type="text"
                  placeholder="Search for verified products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all duration-200"
                />
              </div>
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-6 py-4 bg-white/5 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all duration-200 appearance-none cursor-pointer"
                >
                  {categories.map(category => (
                    <option key={category} value={category} className="bg-gray-800 text-white">
                      {category === 'All' ? '🌟 All Categories' : `📱 ${category}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Products Grid */}
        {products.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-8xl mb-6">🔍</div>
            <h3 className="text-2xl text-white mb-4 font-semibold">No Verified Products Found</h3>
            <p className="text-gray-400 max-w-md mx-auto">
              Try adjusting your search terms or check back later for new verified products.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {products.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// Revolutionary Product Card Design
const ProductCard = ({ product }) => {
  const [imageError, setImageError] = useState(false);
  
  const getTrustScore = () => {
    // Generate trust score based on domain
    const domain = new URL(product.purchase_link).hostname.toLowerCase();
    const scores = {
      'amazon.in': 98,
      'amazon.com': 98,
      'flipkart.com': 95,
      'myntra.com': 92,
      'snapdeal.com': 88,
      'ajio.com': 90
    };
    return scores[domain.replace('www.', '')] || 85;
  };

  const handleExternalLink = (e) => {
    e.preventDefault();
    window.open(product.purchase_link, '_blank', 'noopener,noreferrer');
  };

  const trustScore = getTrustScore();
  const domain = new URL(product.purchase_link).hostname.replace('www.', '');

  return (
    <div className="group relative bg-white/10 backdrop-blur-xl rounded-2xl overflow-hidden border border-white/20 hover:border-cyan-400/50 transition-all duration-500 hover:scale-105 hover:shadow-2xl hover:shadow-cyan-500/25">
      {/* Trust Score Badge */}
      <div className="absolute top-4 left-4 z-10 flex items-center space-x-2">
        <div className={`px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm border ${
          trustScore >= 95 ? 'bg-green-500/20 border-green-400/30 text-green-300' :
          trustScore >= 90 ? 'bg-blue-500/20 border-blue-400/30 text-blue-300' :
          'bg-yellow-500/20 border-yellow-400/30 text-yellow-300'
        }`}>
          🛡️ {trustScore}% Trust
        </div>
      </div>

      {/* Verified Badge */}
      <div className="absolute top-4 right-4 z-10">
        <div className="bg-gradient-to-r from-green-400 to-emerald-500 text-white px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm animate-pulse">
          ✓ Verified
        </div>
      </div>

      {/* Product Image */}
      <div className="aspect-square bg-gradient-to-br from-gray-800 to-gray-900 overflow-hidden relative">
        {product.image_url && !imageError ? (
          <img 
            src={product.image_url} 
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-6xl opacity-50">📦</div>
          </div>
        )}
        
        {/* Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      </div>
      
      {/* Product Info */}
      <div className="p-6">
        <div className="flex items-center justify-between mb-3">
          <span className="inline-block px-3 py-1 bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-400/30 text-purple-300 text-xs rounded-full font-medium">
            📱 {product.category}
          </span>
          <span className="text-xs text-gray-400 font-mono">
            {domain}
          </span>
        </div>
        
        <h3 className="font-bold text-white mb-3 text-lg leading-tight line-clamp-2 group-hover:text-cyan-300 transition-colors">
          {product.name}
        </h3>
        
        <p className="text-gray-400 text-sm mb-4 line-clamp-2 leading-relaxed">
          {product.description}
        </p>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {product.uploaded_by_username.charAt(0).toUpperCase()}
            </div>
            <span className="text-xs text-gray-400">by {product.uploaded_by_username}</span>
          </div>
          
          <button
            onClick={handleExternalLink}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-cyan-400 shadow-lg"
          >
            🛒 Shop Now
          </button>
        </div>
      </div>
    </div>
  );
};

// Interactive Product Upload with Link Scanner
const ProductUpload = ({ setCurrentPage }) => {
  const { token } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Electronics',
    purchase_link: '',
    image: null
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [linkVerification, setLinkVerification] = useState(null);
  const [verifyingLink, setVerifyingLink] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const categories = ['Electronics', 'Fashion', 'Home', 'Books', 'Other'];

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setErrors({ ...errors, image: 'Image must be smaller than 2MB' });
        return;
      }
      setFormData({ ...formData, image: file });
      setErrors({ ...errors, image: null });
    }
  };

  const verifyLink = async (url) => {
    if (!url) return;
    
    setVerifyingLink(true);
    setLinkVerification(null);
    
    // Simulate scanning animation
    let progress = 0;
    const scanInterval = setInterval(() => {
      progress += 10;
      if (progress >= 100) {
        clearInterval(scanInterval);
      }
    }, 100);
    
    try {
      const response = await axios.post(`${API}/verify-link`, { url });
      setLinkVerification(response.data);
    } catch (error) {
      setLinkVerification({
        is_valid: false,
        error_message: 'Error verifying link'
      });
    }
    setVerifyingLink(false);
  };

  const handleLinkChange = (e) => {
    const url = e.target.value;
    setFormData({ ...formData, purchase_link: url });
    
    if (url) {
      const timeoutId = setTimeout(() => {
        if (url === formData.purchase_link) {
          verifyLink(url);
        }
      }, 1000);
      
      return () => clearTimeout(timeoutId);
    } else {
      setLinkVerification(null);
    }
  };

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = error => reject(error);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const newErrors = {};
    if (!formData.name) newErrors.name = 'Product name is required';
    if (!formData.description) newErrors.description = 'Description is required';
    if (!formData.purchase_link) newErrors.purchase_link = 'Purchase link is required';
    if (!linkVerification?.is_valid) newErrors.purchase_link = 'Please provide a valid purchase link';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    setUploadProgress(0);
    setErrors({});

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 200);

    try {
      let imageData = null;
      if (formData.image) {
        imageData = await convertToBase64(formData.image);
      }

      const productData = {
        name: formData.name,
        description: formData.description,
        category: formData.category,
        purchase_link: formData.purchase_link,
        image_data: imageData
      };

      await axios.post(`${API}/products`, productData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setUploadProgress(100);
      
      // Success animation
      setTimeout(() => {
        setFormData({
          name: '',
          description: '',
          category: 'Electronics',
          purchase_link: '',
          image: null
        });
        setLinkVerification(null);
        setUploadProgress(0);
        setCurrentPage('dashboard');
      }, 1000);

    } catch (error) {
      setErrors({ general: error.response?.data?.detail || 'Failed to upload product' });
      setUploadProgress(0);
      clearInterval(progressInterval);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
      <div className="container mx-auto px-6">
        <div className="max-w-3xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-white mb-4 bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
              List Your Product
            </h1>
            <p className="text-xl text-gray-300">
              Our AI will verify your product link for authenticity
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-8 border border-white/20 shadow-2xl">
            {/* Upload Progress */}
            {loading && (
              <div className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-white font-semibold">Uploading Product</span>
                  <span className="text-cyan-400">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 transition-all duration-300 ease-out"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Product Name */}
              <div>
                <label className="block text-sm font-medium text-blue-200 mb-3">
                  📦 Product Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={200}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-4 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all duration-200"
                  placeholder="Enter an amazing product name..."
                />
                {errors.name && <p className="text-red-400 text-sm mt-2">⚠️ {errors.name}</p>}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-blue-200 mb-3">
                  📝 Description *
                </label>
                <textarea
                  required
                  maxLength={1000}
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-4 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none transition-all duration-200"
                  placeholder="Describe what makes this product special..."
                />
                <div className="flex justify-between mt-2">
                  <span></span>
                  <span className="text-sm text-gray-400">{formData.description.length}/1000</span>
                </div>
                {errors.description && <p className="text-red-400 text-sm mt-2">⚠️ {errors.description}</p>}
              </div>

              {/* Category & Image */}
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-3">
                    🏷️ Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-4 bg-white/5 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all duration-200"
                  >
                    {categories.map(category => (
                      <option key={category} value={category} className="bg-gray-800 text-white">
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-blue-200 mb-3">
                    🖼️ Product Image
                  </label>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png"
                    onChange={handleImageChange}
                    className="w-full px-4 py-4 bg-white/5 border border-white/20 rounded-xl text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-cyan-500 file:text-white hover:file:bg-cyan-600 transition-all duration-200"
                  />
                  <p className="text-sm text-gray-400 mt-2">JPG or PNG, max 2MB</p>
                  {errors.image && <p className="text-red-400 text-sm mt-2">⚠️ {errors.image}</p>}
                </div>
              </div>

              {/* Link Verification */}
              <div>
                <label className="block text-sm font-medium text-blue-200 mb-3">
                  🔗 Purchase Link * (Trusted retailers only)
                </label>
                <div className="relative">
                  <input
                    type="url"
                    required
                    value={formData.purchase_link}
                    onChange={handleLinkChange}
                    className="w-full px-4 py-4 pr-12 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-400 transition-all duration-200"
                    placeholder="https://amazon.in/product/..."
                  />
                  {verifyingLink && (
                    <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-cyan-400"></div>
                    </div>
                  )}
                </div>
                
                {/* Link Verification Status */}
                {verifyingLink && (
                  <div className="mt-4 p-4 bg-blue-500/20 border border-blue-400/30 rounded-xl backdrop-blur-sm">
                    <div className="flex items-center space-x-3">
                      <div className="animate-pulse">🔍</div>
                      <span className="text-blue-300 font-medium">Scanning link authenticity...</span>
                    </div>
                    <div className="mt-3 w-full bg-gray-700 rounded-full h-2">
                      <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full animate-pulse"></div>
                    </div>
                  </div>
                )}
                
                {linkVerification && !verifyingLink && (
                  <div className={`mt-4 p-4 rounded-xl backdrop-blur-sm border ${
                    linkVerification.is_valid 
                      ? 'bg-green-500/20 border-green-400/30' 
                      : 'bg-red-500/20 border-red-400/30'
                  }`}>
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">
                        {linkVerification.is_valid ? '✅' : '❌'}
                      </span>
                      <div>
                        <p className={`font-semibold ${
                          linkVerification.is_valid ? 'text-green-300' : 'text-red-300'
                        }`}>
                          {linkVerification.is_valid ? 'Link Verified!' : 'Verification Failed'}
                        </p>
                        <p className={`text-sm ${
                          linkVerification.is_valid ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {linkVerification.is_valid 
                            ? 'This link leads to a trusted retailer' 
                            : linkVerification.error_message
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                
                {errors.purchase_link && (
                  <p className="text-red-400 text-sm mt-2">⚠️ {errors.purchase_link}</p>
                )}

                <div className="mt-3 text-sm text-gray-400">
                  ✅ Supported: Amazon, Flipkart, Myntra, Snapdeal, Ajio
                </div>
              </div>

              {errors.general && (
                <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-200 backdrop-blur-sm">
                  ⚠️ {errors.general}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || verifyingLink || !linkVerification?.is_valid}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white py-4 px-6 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 transition-all duration-200 shadow-lg"
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Publishing Product...
                  </span>
                ) : '🚀 Publish Product'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

// Futuristic Admin Dashboard
const AdminDashboard = () => {
  const { token } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const [analyticsResponse, productsResponse] = await Promise.all([
        axios.get(`${API}/admin/analytics`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/admin/products`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      
      setAnalytics(analyticsResponse.data);
      setProducts(productsResponse.data);
    } catch (error) {
      console.error('Error fetching admin data:', error);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white/10 backdrop-blur-sm animate-pulse h-32 rounded-2xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 pt-24 pb-12">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4 bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
            👑 Control Hub
          </h1>
          <p className="text-xl text-gray-300">
            Platform analytics and verification insights
          </p>
        </div>
        
        {/* Analytics Cards */}
        {analytics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            <StatCard
              icon="📊"
              title="Total Products"
              value={analytics.total_products}
              color="from-blue-500 to-cyan-500"
              trend="+12%"
            />
            <StatCard
              icon="✅"
              title="Verified Products"
              value={analytics.verified_products}
              color="from-green-500 to-emerald-500"
              trend="+8%"
            />
            <StatCard
              icon="❌"
              title="Rejected Products"
              value={analytics.rejected_products}
              color="from-red-500 to-pink-500"
              trend="-5%"
            />
            <StatCard
              icon="🎯"
              title="Success Rate"
              value={`${analytics.success_rate}%`}
              color="from-purple-500 to-violet-500"
              trend="+2%"
            />
          </div>
        )}
        
        {/* Recent Products Table */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 overflow-hidden">
          <div className="p-6 border-b border-white/20">
            <h3 className="text-2xl font-bold text-white flex items-center">
              📦 Recent Product Submissions
            </h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-4 px-6 text-gray-300 font-semibold">Product</th>
                  <th className="text-left py-4 px-6 text-gray-300 font-semibold">Category</th>
                  <th className="text-left py-4 px-6 text-gray-300 font-semibold">Submitted By</th>
                  <th className="text-left py-4 px-6 text-gray-300 font-semibold">Status</th>
                  <th className="text-left py-4 px-6 text-gray-300 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {products.slice(0, 10).map(product => (
                  <tr key={product.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-4 px-6">
                      <div>
                        <div className="font-semibold text-white mb-1">{product.name}</div>
                        <div className="text-sm text-gray-400 truncate max-w-xs">
                          {product.description}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-block px-3 py-1 bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-400/30 text-purple-300 text-xs rounded-full">
                        📱 {product.category}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {product.uploaded_by_username.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-gray-300">{product.uploaded_by_username}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center text-xs px-3 py-1 rounded-full font-semibold ${
                        product.verification_status === 'verified' 
                          ? 'bg-green-500/20 border border-green-400/30 text-green-300' 
                          : 'bg-red-500/20 border border-red-400/30 text-red-300'
                      }`}>
                        <span className={`w-2 h-2 rounded-full mr-2 ${
                          product.verification_status === 'verified' ? 'bg-green-400' : 'bg-red-400'
                        }`}></span>
                        {product.verification_status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-400">
                      {new Date(product.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, title, value, color, trend }) => (
  <div className={`bg-gradient-to-br ${color} p-6 rounded-2xl shadow-2xl transform hover:scale-105 transition-all duration-300`}>
    <div className="flex items-center justify-between mb-4">
      <span className="text-3xl">{icon}</span>
      <span className="text-xs bg-white/20 px-2 py-1 rounded-full text-white font-semibold">
        {trend}
      </span>
    </div>
    <h3 className="text-white/80 text-sm font-semibold mb-2">{title}</h3>
    <p className="text-3xl font-bold text-white">{value}</p>
  </div>
);

// Register Form (keeping similar style)
const RegisterForm = ({ setCurrentPage }) => {
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.username || formData.username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }
    
    if (!formData.email || !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    
    if (!formData.password || formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }
    
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = 'Password must contain uppercase, lowercase, and numbers';
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const formErrors = validateForm();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setLoading(true);
    setErrors({});

    const result = await register(formData.username, formData.email, formData.password);

    if (!result.success) {
      setErrors({ general: result.error });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500/30 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-8 shadow-2xl border border-white/20">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <span className="text-3xl">⚡</span>
            </div>
            <h2 className="text-3xl font-bold text-white mb-2">Join Vitaledge</h2>
            <p className="text-blue-200">Start your trusted selling journey</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-blue-200 mb-2">
                👤 Username
              </label>
              <input
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent backdrop-blur-sm transition-all duration-200"
                placeholder="Choose a unique username"
              />
              {errors.username && <p className="text-red-400 text-sm mt-1">⚠️ {errors.username}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-blue-200 mb-2">
                📧 Email Address
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent backdrop-blur-sm transition-all duration-200"
                placeholder="Enter your email"
              />
              {errors.email && <p className="text-red-400 text-sm mt-1">⚠️ {errors.email}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-blue-200 mb-2">
                🔐 Password
              </label>
              <input
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent backdrop-blur-sm transition-all duration-200"
                placeholder="Create a strong password"
              />
              {errors.password && <p className="text-red-400 text-sm mt-1">⚠️ {errors.password}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-blue-200 mb-2">
                🔒 Confirm Password
              </label>
              <input
                type="password"
                required
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-blue-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:border-transparent backdrop-blur-sm transition-all duration-200"
                placeholder="Confirm your password"
              />
              {errors.confirmPassword && <p className="text-red-400 text-sm mt-1">⚠️ {errors.confirmPassword}</p>}
            </div>

            {errors.general && (
              <div className="p-4 bg-red-500/20 border border-red-500/30 rounded-xl text-red-200 text-sm backdrop-blur-sm">
                ⚠️ {errors.general}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-pink-600 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-pink-400 disabled:opacity-50 transform hover:scale-105 transition-all duration-200 shadow-lg"
            >
              {loading ? 'Creating Account...' : '✨ Create Account'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-blue-200 text-sm">
              Already have an account?{' '}
              <button
                onClick={() => setCurrentPage('login')}
                className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors duration-200"
              >
                Sign In
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main App Component
const App = () => {
  const [currentPage, setCurrentPage] = useState('login');

  return (
    <AuthProvider>
      <div className="App">
        <AuthenticatedApp currentPage={currentPage} setCurrentPage={setCurrentPage} />
      </div>
    </AuthProvider>
  );
};

const AuthenticatedApp = ({ currentPage, setCurrentPage }) => {
  const { user, loading } = useAuth();
  
  useEffect(() => {
    if (!loading) {
      if (user) {
        if (currentPage === 'login' || currentPage === 'register') {
          setCurrentPage('dashboard');
        }
      } else {
        if (currentPage !== 'register') {
          setCurrentPage('login');
        }
      }
    }
  }, [user, loading, currentPage, setCurrentPage]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg animate-bounce">
            <span className="text-3xl">⚡</span>
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">Vitaledge</h2>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!user) {
    if (currentPage === 'register') {
      return <RegisterForm setCurrentPage={setCurrentPage} />;
    }
    return <LoginForm setCurrentPage={setCurrentPage} />;
  }

  return (
    <>
      <Header currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <main>
        {currentPage === 'dashboard' && <ProductGrid />}
        {currentPage === 'upload' && <ProductUpload setCurrentPage={setCurrentPage} />}
        {currentPage === 'admin' && user.role === 'admin' && <AdminDashboard />}
      </main>
    </>
  );
};

export default App;