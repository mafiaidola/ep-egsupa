import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../components/ui/alert-dialog';
import { Plus, MapPin, CheckCircle, Clock, Edit, Trash2, Star, LayoutGrid, List, AlignJustify, Eye, X, Package, ShoppingCart, Search, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import api from '../utils/api';
import { getHighAccuracyLocation } from '../utils/gps';
import { exportVisitsToPDF } from '../utils/pdfExport';
import { format } from 'date-fns';
import { useLanguage } from '../contexts/LanguageContext';

const Visits = ({ user, onLogout }) => {
  const { t } = useLanguage();
  const [visits, setVisits] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [products, setProducts] = useState([]);
  const [showDialog, setShowDialog] = useState(false);
  const [editingVisit, setEditingVisit] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [visitToDelete, setVisitToDelete] = useState(null);
  const [viewMode, setViewMode] = useState('grid'); // 'grid', 'list', 'detailed'
  const [selectedVisit, setSelectedVisit] = useState(null); // For details modal
  const [formData, setFormData] = useState({
    clinic_id: '',
    visit_reason: '',
    visit_result: '',
    notes: '',
    attendees: [],  // Changed to array for autocomplete
    attendees_text: '', // Text input for searching
    samples_provided: [],
    follow_up_date: '',
    visit_rating: 0,
    latitude: null,
    longitude: null,
    status: 'completed',
    // Embedded Order Data
    embedded_order: {
      enabled: false,
      order_type: '', // 'demo' or 'regular'
      products: [],   // [{product_id, quantity, price}]
      total_amount: 0,
      // Payment fields
      payment_status: 'unpaid', // 'full', 'partial', 'unpaid'
      payment_method: '',
      amount_paid: 0,
      // Discount fields
      discount_type: '',
      discount_value: 0,
      discount_reason: '',
      // Installment fields
      schedule_type: 'monthly',
      installments_count: 3,
      first_due_date: '',
      // Notes
      order_notes: ''
    }
  });
  const [loading, setLoading] = useState(false);

  // Attendees Autocomplete
  const [users, setUsers] = useState([]);
  const [attendeesSearch, setAttendeesSearch] = useState('');
  const [showAttendeeSuggestions, setShowAttendeeSuggestions] = useState(false);

  // Smart Filtering State
  const [filters, setFilters] = useState({
    dateFrom: '',
    dateTo: '',
    clinic_id: '',
    visit_reason: '',
    search: ''
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchVisits();
    fetchClinics();
    fetchProducts();
    fetchUsers();
  }, []);

  const fetchVisits = async () => {
    try {
      const response = await api.get('/visits');
      setVisits(response.data);
    } catch (error) {
      toast.error('Failed to load visits');
    }
  };

  const fetchClinics = async () => {
    try {
      const response = await api.get('/clinics');
      setClinics(response.data.items || response.data);
    } catch (error) {
      toast.error('Failed to load clinics');
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products');
      setProducts(response.data.items || response.data);
    } catch (error) {
      console.error('Failed to load products');
    }
  };

  const fetchUsers = async (search = '') => {
    try {
      const response = await api.get(`/users/autocomplete?q=${search}`);
      setUsers(response.data);
    } catch (error) {
      console.error('Failed to load users');
    }
  };

  const resetForm = () => {
    setFormData({
      clinic_id: '',
      visit_reason: '',
      visit_result: '',
      notes: '',
      attendees: [],
      attendees_text: '',
      samples_provided: [],
      follow_up_date: '',
      visit_rating: 0,
      latitude: null,
      longitude: null,
      status: 'completed',
      embedded_order: {
        enabled: false,
        order_type: '',
        products: [],
        total_amount: 0,
        payment_status: 'unpaid',
        payment_method: '',
        amount_paid: 0,
        discount_type: '',
        discount_value: 0,
        discount_reason: '',
        schedule_type: 'monthly',
        installments_count: 3,
        first_due_date: '',
        order_notes: ''
      }
    });
    setEditingVisit(null);
    setAttendeesSearch('');
  };

  const handleEdit = (visit) => {
    setEditingVisit(visit);
    setFormData({
      clinic_id: visit.clinic_id,
      visit_reason: visit.visit_reason || '',
      visit_result: visit.visit_result || '',
      notes: visit.notes || '',
      attendees: visit.attendees || [],
      attendees_text: '',
      samples_provided: visit.samples_provided || [],
      follow_up_date: visit.follow_up_date ? new Date(visit.follow_up_date).toISOString().slice(0, 16) : '',
      visit_rating: visit.visit_rating || 0,
      latitude: visit.latitude,
      longitude: visit.longitude,
      status: visit.status,
      embedded_order: visit.embedded_order || {
        enabled: false,
        order_type: '',
        products: [],
        total_amount: 0,
        payment_status: 'unpaid',
        payment_method: '',
        amount_paid: 0,
        discount_type: '',
        discount_value: 0,
        discount_reason: '',
        schedule_type: 'monthly',
        installments_count: 3,
        first_due_date: '',
        order_notes: ''
      }
    });
    setShowDialog(true);
  };

  // Embedded Order Helpers
  const addOrderProduct = () => {
    setFormData(prev => {
      // Use prev state for products, not external formData
      const currentEmbeddedOrder = prev.embedded_order || {
        enabled: true,
        order_type: 'sale',
        products: [],
        total_amount: 0,
        payment_status: 'unpaid',
        payment_method: '',
        amount_paid: 0,
        discount_type: '',
        discount_value: 0,
        discount_reason: '',
        schedule_type: 'monthly',
        installments_count: 3,
        first_due_date: '',
        order_notes: ''
      };

      const currentProducts = currentEmbeddedOrder.products || [];

      // Demo order limit check
      if (prev.visit_reason === 'product_demo' && currentProducts.length >= 6) {
        toast.error('طلبات العينات: بحد أقصى 6 منتجات');
        return prev;
      }

      const newProduct = { product_id: '', quantity: 1, price: 0, product_name: '' };

      return {
        ...prev,
        embedded_order: {
          ...currentEmbeddedOrder,
          enabled: true,
          products: [...currentProducts, newProduct]
        }
      };
    });
  };

  const removeOrderProduct = (index) => {
    const currentProducts = formData.embedded_order?.products || [];
    const newProducts = currentProducts.filter((_, i) => i !== index);
    updateEmbeddedOrder('products', newProducts);
    calculateOrderTotal(newProducts);
  };

  const updateOrderProduct = (index, field, value) => {
    const currentProducts = formData.embedded_order?.products || [];
    const newProducts = currentProducts.map((item, i) => {
      if (i !== index) return item;
      const updated = { ...item, [field]: value };
      // Auto-fill price when product selected
      if (field === 'product_id') {
        const product = products.find(p => p.id === value);
        if (product) {
          updated.price = product.price;
          updated.product_name = product.name;
        }
      }
      return updated;
    });
    updateEmbeddedOrder('products', newProducts);
    calculateOrderTotal(newProducts);
  };

  const updateEmbeddedOrder = (field, value) => {
    setFormData(prev => {
      const currentEmbeddedOrder = prev.embedded_order || {
        enabled: true,
        products: [],
        total_amount: 0,
        payment_status: 'unpaid',
        payment_method: '',
        amount_paid: 0,
        discount_type: '',
        discount_value: 0,
        discount_reason: '',
        schedule_type: 'monthly',
        installments_count: 3,
        first_due_date: '',
        order_notes: ''
      };
      return {
        ...prev,
        embedded_order: {
          ...currentEmbeddedOrder,
          [field]: value
        }
      };
    });
  };

  const calculateOrderTotal = (orderProducts) => {
    const prods = orderProducts || [];
    const subtotal = prods.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 0)), 0);
    let total = subtotal;

    const discount = formData.embedded_order?.discount_value || 0;
    if (formData.embedded_order?.discount_type === 'percentage') {
      total = subtotal - (subtotal * discount / 100);
    } else if (discount > 0) {
      total = subtotal - discount;
    }

    // Use functional update to avoid stale state
    setFormData(prev => {
      const currentEmbeddedOrder = prev.embedded_order || {
        enabled: true,
        products: prods,
        total_amount: 0,
        payment_status: 'unpaid',
        payment_method: '',
        amount_paid: 0,
        discount_type: '',
        discount_value: 0,
        discount_reason: '',
        schedule_type: 'monthly',
        installments_count: 3,
        first_due_date: '',
        order_notes: ''
      };
      return {
        ...prev,
        embedded_order: {
          ...currentEmbeddedOrder,
          total_amount: Math.max(0, total)
        }
      };
    });
  };

  // Attendees Autocomplete Helpers
  const handleAttendeesSearchChange = async (searchText) => {
    setAttendeesSearch(searchText);
    if (searchText.length >= 2) {
      await fetchUsers(searchText);
      setShowAttendeeSuggestions(true);
    } else {
      setShowAttendeeSuggestions(false);
    }
  };

  const addAttendee = (user) => {
    if (!formData.attendees.find(a => a.id === user.id)) {
      setFormData({
        ...formData,
        attendees: [...formData.attendees, { id: user.id, name: user.full_name }]
      });
    }
    setAttendeesSearch('');
    setShowAttendeeSuggestions(false);
  };

  const removeAttendee = (userId) => {
    setFormData({
      ...formData,
      attendees: formData.attendees.filter(a => a.id !== userId)
    });
  };


  const handleDeleteClick = (visit) => {
    setVisitToDelete(visit);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!visitToDelete) return;

    try {
      await api.delete(`/visits/${visitToDelete.id}`);
      toast.success('Visit deleted successfully');
      setDeleteDialogOpen(false);
      setVisitToDelete(null);
      fetchVisits();
    } catch (error) {
      toast.error('Failed to delete visit');
    }
  };

  const addSample = () => {
    setFormData({
      ...formData,
      samples_provided: [...formData.samples_provided, { product_id: '', quantity: 1 }]
    });
  };

  const removeSample = (index) => {
    setFormData({
      ...formData,
      samples_provided: formData.samples_provided.filter((_, i) => i !== index)
    });
  };

  const updateSample = (index, field, value) => {
    const updated = formData.samples_provided.map((sample, i) =>
      i === index ? { ...sample, [field]: value } : sample
    );
    setFormData({ ...formData, samples_provided: updated });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Silent high-accuracy GPS capture in background
    let latitude = null;
    let longitude = null;
    try {
      const location = await getHighAccuracyLocation({
        targetAccuracy: 10,
        maxAttempts: 3
      });
      latitude = location.latitude;
      longitude = location.longitude;
    } catch {
      // Silent fail - continue without location
    }

    const submitData = {
      ...formData,
      latitude,
      longitude,
      follow_up_date: formData.follow_up_date ? new Date(formData.follow_up_date).toISOString() : null,
      samples_provided: formData.samples_provided.map(s => ({
        product_id: s.product_id,
        product_name: products.find(p => p.id === s.product_id)?.name || '',
        quantity: parseInt(s.quantity)
      }))
    };

    try {
      if (editingVisit) {
        await api.put(`/visits/${editingVisit.id}`, submitData);
        toast.success('Visit updated successfully');
      } else {
        await api.post('/visits', submitData);
        toast.success('Visit logged successfully');
      }
      setShowDialog(false);
      resetForm();
      fetchVisits();
    } catch (error) {
      toast.error(editingVisit ? 'Failed to update visit' : 'Failed to log visit');
    } finally {
      setLoading(false);
    }
  };

  const handleDialogClose = (open) => {
    setShowDialog(open);
    if (!open) {
      resetForm();
    }
  };

  // Helper to get color classes based on status logic
  const getStatusColor = (visit) => {
    if (visit.is_verified) return { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-700', icon: 'text-green-600' };
    if (visit.status === 'completed') return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-700', icon: 'text-blue-600' };
    if (visit.status === 'planned') return { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', icon: 'text-yellow-600' };
    if (visit.status === 'cancelled') return { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-700', icon: 'text-red-600' };
    return { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700', icon: 'text-slate-600' };
  };

  const renderVisitCard = (visit) => {
    const clinic = clinics.find((c) => c.id === visit.clinic_id);
    const colors = getStatusColor(visit);

    // Grid View Card
    if (viewMode === 'grid') {
      return (
        <Card
          key={visit.id}
          className={`group cursor-pointer hover:shadow-lg transition-all duration-200 border-2 ${colors.border} ${colors.bg}`}
          onClick={() => setSelectedVisit(visit)}
        >
          <div className="p-5 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-slate-900 line-clamp-1">{clinic?.name || 'Unknown Clinic'}</h3>
                <p className={`text-sm font-medium mt-1 ${colors.text} flex items-center gap-1`}>
                  {visit.is_verified ? <CheckCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                  {visit.is_verified ? 'Verified' : visit.status.charAt(0).toUpperCase() + visit.status.slice(1)}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-white/60 flex items-center justify-center shadow-sm">
                <MapPin className={`h-5 w-5 ${colors.icon}`} />
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 opacity-70" />
                <span>{format(new Date(visit.visit_date), 'PPp')}</span>
              </div>
              <div className="flex items-center gap-2">
                {/* Star Rating Display */}
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${star <= (visit.visit_rating || 0) ? 'text-yellow-400 fill-yellow-400' : 'text-slate-300'}`}
                    />
                  ))}
                </div>
                <span className="text-slate-500">{visit.visit_result?.replace('_', ' ') || 'N/A'}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200/50 flex justify-between items-center">
              <span className="text-xs text-slate-500 font-medium tracking-wide">CLICK FOR DETAILS</span>
              <Eye className="h-4 w-4 text-slate-400 group-hover:text-primary transition-colors" />
            </div>
          </div>
        </Card>
      );
    }

    // List View Card (Compact)
    if (viewMode === 'list') {
      return (
        <div
          key={visit.id}
          onClick={() => setSelectedVisit(visit)}
          className={`flex items-center gap-4 p-4 rounded-xl border ${colors.border} ${colors.bg} cursor-pointer hover:shadow-md transition-all`}
        >
          <div className={`p-3 rounded-full bg-white/60 shadow-sm`}>
            <MapPin className={`h-5 w-5 ${colors.icon}`} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-slate-900 truncate">{clinic?.name || 'Unknown Clinic'}</h3>
            <p className="text-sm text-slate-500">{format(new Date(visit.visit_date), 'PPp')}</p>
          </div>

          <div className="hidden sm:block text-right">
            <p className={`text-sm font-medium ${colors.text}`}>
              {visit.is_verified ? 'Verified' : visit.status}
            </p>
            <p className="text-xs text-slate-500">
              {visit.visit_result?.replace('_', ' ')}
            </p>
          </div>

          <Eye className="h-5 w-5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>
      );
    }

    // Detailed View (Expanded Row)
    return (
      <div
        key={visit.id}
        className={`p-6 rounded-xl border-l-4 ${colors.border.replace('border-', 'border-l-')} bg-white shadow-sm hover:shadow-md transition-all cursor-pointer space-y-4`}
        onClick={() => setSelectedVisit(visit)}
      >
        <div className="flex justify-between items-start">
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-lg ${colors.bg} flex items-center justify-center`}>
              <MapPin className={`h-6 w-6 ${colors.icon}`} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">{clinic?.name || 'Unknown Clinic'}</h3>
              <div className="flex items-center gap-3 mt-1 text-sm text-slate-600">
                <span>{format(new Date(visit.visit_date), 'PPp')}</span>
                <span>•</span>
                <span className="font-medium">{visit.visit_reason?.replace('_', ' ')}</span>
              </div>
            </div>
          </div>
          <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${colors.bg} ${colors.text}`}>
            {visit.is_verified ? 'Verified Visit' : visit.status}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pl-16">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Outcome</p>
            <p className="text-slate-900 mt-1">{visit.visit_result?.replace('_', ' ')}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Attendees</p>
            <p className="text-slate-900 mt-1">{visit.attendees || '-'}</p>
          </div>
          {visit.visit_rating > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Rating</p>
              <div className="flex gap-0.5 mt-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < visit.visit_rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'}`} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // Smart Filter Logic
  const filteredVisits = visits.filter(visit => {
    // Date range filter
    if (filters.dateFrom) {
      const visitDate = new Date(visit.visit_date);
      const fromDate = new Date(filters.dateFrom);
      if (visitDate < fromDate) return false;
    }
    if (filters.dateTo) {
      const visitDate = new Date(visit.visit_date);
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59);
      if (visitDate > toDate) return false;
    }

    // Clinic filter
    if (filters.clinic_id && visit.clinic_id !== filters.clinic_id) return false;

    // Visit reason filter
    if (filters.visit_reason && visit.visit_reason !== filters.visit_reason) return false;

    // Search filter (clinic name, notes)
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const clinic = clinics.find(c => c.id === visit.clinic_id);
      const clinicName = clinic?.name?.toLowerCase() || '';
      const notes = (visit.notes || '').toLowerCase();
      if (!clinicName.includes(searchLower) && !notes.includes(searchLower)) return false;
    }

    return true;
  });

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      dateFrom: '',
      dateTo: '',
      clinic_id: '',
      visit_reason: '',
      search: ''
    });
  };

  return (
    <Layout user={user} onLogout={onLogout}>
      <div className="p-4 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold text-slate-900">{t('visitsReference')}</h1>
            <p className="text-slate-600 mt-1">{t('manageFieldVisits')}</p>
          </div>

          <div className="flex items-center gap-2">
            {/* View Switcher */}
            <div className="flex bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                title="Grid View"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                title="List View"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('detailed')}
                className={`p-2 rounded-md transition-all ${viewMode === 'detailed' ? 'bg-white shadow-sm text-primary' : 'text-slate-500 hover:text-slate-700'}`}
                title="Detailed View"
              >
                <AlignJustify className="h-4 w-4" />
              </button>
            </div>

            {/* Smart Filter Toggle */}
            <Button
              variant={showFilters ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="relative"
            >
              <Search className="h-4 w-4 mr-2" />
              {t('filters') || 'فلترة'}
              {(filters.dateFrom || filters.dateTo || filters.clinic_id || filters.visit_reason || filters.search) && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full" />
              )}
            </Button>

            {/* PDF Export Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                try {
                  exportVisitsToPDF(filteredVisits, t('visitsReference') || 'تقرير الزيارات');
                  toast.success(t('exportSuccess') || 'تم تصدير التقرير بنجاح');
                } catch (error) {
                  toast.error(t('exportFailed') || 'فشل تصدير التقرير');
                }
              }}
              disabled={filteredVisits.length === 0}
            >
              <FileDown className="h-4 w-4 mr-2" />
              PDF
            </Button>

            {user?.role !== 'manager' && (
              <Dialog open={showDialog} onOpenChange={handleDialogClose}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-primary/90 rounded-full shadow-lg shadow-primary/20">
                    <Plus className="h-4 w-4 mr-2" />
                    {t('logVisit')}
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{editingVisit ? t('editVisit') : t('logNewVisit')}</DialogTitle>
                  </DialogHeader>
                  {/* Form Component Logic (Same as before but cleaner) */}
                  <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Clinic Select */}
                    <div>
                      <Label htmlFor="clinic">Clinic *</Label>
                      <Select
                        value={formData.clinic_id}
                        onValueChange={(value) => {
                          setFormData({ ...formData, clinic_id: value });
                          setLocationVerified(false);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select clinic" />
                        </SelectTrigger>
                        <SelectContent>
                          {clinics.map((clinic) => (
                            <SelectItem key={clinic.id} value={clinic.id}>
                              {clinic.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Visit Reason/Result (Merged) */}
                    <div>
                      <div>
                        <Label htmlFor="visit_reason">{t('visitReason')} / {t('visitResult')} *</Label>
                        <Select
                          value={formData.visit_reason}
                          onValueChange={(value) => setFormData({ ...formData, visit_reason: value, visit_result: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t('selectReason')} />
                          </SelectTrigger>
                          <SelectContent>
                            {/* Positive Outcomes */}
                            <SelectItem value="successful">✅ {t('successful')}</SelectItem>
                            <SelectItem value="doctor_interested">🤔 {t('doctorInterested')}</SelectItem>
                            {/* Follow-up Needed */}
                            <SelectItem value="needs_follow_up">📞 {t('needsFollowUp')}</SelectItem>
                            <SelectItem value="follow_up">🔄 {t('followUp')}</SelectItem>
                            {/* Special Visit Types */}
                            <SelectItem value="product_demo">🎁 {t('productDemo')}</SelectItem>
                            <SelectItem value="place_order">🛒 {t('placeOrderReason')}</SelectItem>
                            <SelectItem value="issue">🔧 {t('issueResolution')}</SelectItem>
                            <SelectItem value="opening_clinic">🏥 {t('clinicOpening')}</SelectItem>
                            {/* Negative Outcomes */}
                            <SelectItem value="responsible_absent">❌ {t('personAbsent')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Attendees Autocomplete */}
                    <div className="relative">
                      <Label>الحاضرون</Label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {formData.attendees.map((attendee) => (
                          <span
                            key={attendee.id}
                            className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-full text-sm"
                          >
                            {attendee.name}
                            <button
                              type="button"
                              onClick={() => removeAttendee(attendee.id)}
                              className="hover:bg-primary/20 rounded-full p-0.5"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input
                          value={attendeesSearch}
                          onChange={(e) => handleAttendeesSearchChange(e.target.value)}
                          placeholder="ابحث عن شخص لإضافته..."
                          className="pl-10"
                          onFocus={() => attendeesSearch.length >= 2 && setShowAttendeeSuggestions(true)}
                          onBlur={() => setTimeout(() => setShowAttendeeSuggestions(false), 200)}
                        />
                        {showAttendeeSuggestions && users.length > 0 && (
                          <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg z-50 max-h-40 overflow-y-auto">
                            {users.map((user) => (
                              <button
                                key={user.id}
                                type="button"
                                onClick={() => addAttendee(user)}
                                className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm flex justify-between items-center"
                              >
                                <span>{user.full_name}</span>
                                <span className="text-xs text-slate-400">{user.role}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Embedded Order Section - Shows based on visit_reason */}
                    {(formData.visit_reason === 'product_demo' || formData.visit_reason === 'place_order') && (
                      <div className={`p-4 rounded-lg border-2 ${formData.visit_reason === 'product_demo'
                        ? 'bg-purple-50 border-purple-200'
                        : 'bg-green-50 border-green-200'
                        }`}>
                        {/* Header */}
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            {formData.visit_reason === 'product_demo' ? (
                              <Package className="h-5 w-5 text-purple-600" />
                            ) : (
                              <ShoppingCart className="h-5 w-5 text-green-600" />
                            )}
                            <Label className="text-base font-semibold">
                              {formData.visit_reason === 'product_demo' ? '📦 طلب عينات (Demo)' : '🛒 طلب عادي'}
                            </Label>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addOrderProduct}
                            className="text-xs h-8"
                          >
                            <Plus className="h-3 w-3 mr-1" /> إضافة منتج
                          </Button>
                        </div>

                        {/* Demo Order Info */}
                        {formData.visit_reason === 'product_demo' && (
                          <div className="mb-3 p-2 bg-purple-100 rounded text-xs text-purple-700">
                            ℹ️ طلبات العينات: بحد أقصى 6 منتجات، كمية 1 لكل منتج، مجاناً
                          </div>
                        )}

                        {/* Products List */}
                        {(!formData.embedded_order?.products || formData.embedded_order.products.length === 0) && (
                          <p className="text-xs text-slate-500 italic text-center py-3 bg-white/50 rounded">
                            لم يتم إضافة منتجات بعد - اضغط "إضافة منتج" للبدء
                          </p>
                        )}

                        {/* Products List */}
                        {(() => {
                          try {
                            const orderProducts = formData.embedded_order?.products || [];
                            if (orderProducts.length === 0) return null;

                            return orderProducts.map((item, idx) => (
                              <div key={`product-${idx}`} className="flex gap-2 mb-2 items-center bg-white/80 p-2 rounded-lg shadow-sm">
                                <Select
                                  value={item.product_id && item.product_id !== '' ? item.product_id : undefined}
                                  onValueChange={(value) => updateOrderProduct(idx, 'product_id', value)}
                                >
                                  <SelectTrigger className="flex-1 bg-white min-w-[140px]">
                                    <SelectValue placeholder="اختر المنتج..." />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {(products || []).filter(p => p && p.id).map((product) => (
                                      <SelectItem key={product.id} value={String(product.id)}>
                                        {product.name || 'منتج'} - {product.price || 0} ج.م
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <Input
                                  type="number"
                                  min="1"
                                  max={formData.visit_reason === 'product_demo' ? 1 : 999}
                                  value={item.quantity || 1}
                                  onChange={(e) => updateOrderProduct(idx, 'quantity', parseInt(e.target.value) || 1)}
                                  className="w-16 bg-white text-center"
                                  placeholder="كمية"
                                />
                                <span className="text-sm font-semibold min-w-[70px] text-right text-slate-700">
                                  {((item.price || 0) * (item.quantity || 1)).toFixed(0)} ج.م
                                </span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeOrderProduct(idx)}
                                  className="h-8 w-8 text-red-500 hover:bg-red-50 flex-shrink-0"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ));
                          } catch (error) {
                            console.error('Error rendering products:', error);
                            return <p className="text-red-500 text-sm">خطأ في عرض المنتجات</p>;
                          }
                        })()}

                        {/* Order Details - Only show when products exist */}
                        {(formData.embedded_order?.products?.length || 0) > 0 && (
                          <div className="mt-4 pt-4 border-t border-slate-200/50 space-y-3">

                            {/* Regular Order - Payment & Discount Options */}
                            {formData.visit_reason === 'place_order' && (
                              <>
                                {/* Payment Status */}
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <Label className="text-xs font-medium text-slate-600">حالة الدفع</Label>
                                    <Select
                                      value={formData.embedded_order?.payment_status || 'unpaid'}
                                      onValueChange={(v) => updateEmbeddedOrder('payment_status', v)}
                                    >
                                      <SelectTrigger className="bg-white h-9 text-sm">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="full">💰 مدفوع بالكامل</SelectItem>
                                        <SelectItem value="partial">📊 دفع جزئي</SelectItem>
                                        <SelectItem value="unpaid">⏳ آجل (غير مدفوع)</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>

                                  {/* Payment Method - Only for full/partial */}
                                  {(formData.embedded_order?.payment_status === 'full' || formData.embedded_order?.payment_status === 'partial') && (
                                    <div>
                                      <Label className="text-xs font-medium text-slate-600">طريقة الدفع</Label>
                                      <Select
                                        value={formData.embedded_order?.payment_method || 'none'}
                                        onValueChange={(v) => updateEmbeddedOrder('payment_method', v)}
                                      >
                                        <SelectTrigger className="bg-white h-9 text-sm">
                                          <SelectValue placeholder="اختر..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="cash">💵 كاش</SelectItem>
                                          <SelectItem value="bank_transfer">🏦 تحويل بنكي</SelectItem>
                                          <SelectItem value="e_wallet">📱 محفظة الكترونية</SelectItem>
                                          <SelectItem value="instapay">⚡ انستاباي</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  )}
                                </div>

                                {/* Partial Payment - Amount Paid */}
                                {formData.embedded_order?.payment_status === 'partial' && (
                                  <div>
                                    <Label className="text-xs font-medium text-slate-600">المبلغ المدفوع</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      value={formData.embedded_order?.amount_paid || ''}
                                      onChange={(e) => updateEmbeddedOrder('amount_paid', parseFloat(e.target.value) || 0)}
                                      className="bg-white h-9"
                                      placeholder="أدخل المبلغ المدفوع..."
                                    />
                                  </div>
                                )}

                                {/* Credit/Installment Options */}
                                {(formData.embedded_order?.payment_status === 'unpaid' || formData.embedded_order?.payment_status === 'partial') && (
                                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
                                    <Label className="text-xs font-semibold text-amber-700">📅 جدولة الأقساط</Label>
                                    <div className="grid grid-cols-2 gap-2">
                                      <div>
                                        <Label className="text-[10px] text-slate-500">نوع الجدولة</Label>
                                        <Select
                                          value={formData.embedded_order?.schedule_type || 'monthly'}
                                          onValueChange={(v) => updateEmbeddedOrder('schedule_type', v)}
                                        >
                                          <SelectTrigger className="bg-white h-8 text-xs">
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="monthly">شهري</SelectItem>
                                            <SelectItem value="weekly">أسبوعي</SelectItem>
                                            <SelectItem value="regular">كل X يوم</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </div>
                                      <div>
                                        <Label className="text-[10px] text-slate-500">عدد الأقساط</Label>
                                        <Input
                                          type="number"
                                          min="1"
                                          max="24"
                                          value={formData.embedded_order?.installments_count || 3}
                                          onChange={(e) => updateEmbeddedOrder('installments_count', parseInt(e.target.value) || 3)}
                                          className="bg-white h-8 text-xs"
                                        />
                                      </div>
                                    </div>
                                    <div>
                                      <Label className="text-[10px] text-slate-500">تاريخ أول قسط</Label>
                                      <Input
                                        type="date"
                                        value={formData.embedded_order?.first_due_date || ''}
                                        onChange={(e) => updateEmbeddedOrder('first_due_date', e.target.value)}
                                        className="bg-white h-8 text-xs"
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* Discount Section */}
                                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                  <Label className="text-xs font-semibold text-blue-700 block mb-2">🏷️ الخصم</Label>
                                  <div className="grid grid-cols-3 gap-2">
                                    <div>
                                      <Label className="text-[10px] text-slate-500">نوع الخصم</Label>
                                      <Select
                                        value={formData.embedded_order?.discount_type || 'none'}
                                        onValueChange={(v) => updateEmbeddedOrder('discount_type', v)}
                                      >
                                        <SelectTrigger className="bg-white h-8 text-xs">
                                          <SelectValue placeholder="بدون" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="none">بدون خصم</SelectItem>
                                          <SelectItem value="percentage">نسبة %</SelectItem>
                                          <SelectItem value="fixed">مبلغ ثابت</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    {formData.embedded_order?.discount_type && formData.embedded_order?.discount_type !== 'none' && (
                                      <>
                                        <div>
                                          <Label className="text-[10px] text-slate-500">
                                            {formData.embedded_order.discount_type === 'percentage' ? 'النسبة %' : 'المبلغ'}
                                          </Label>
                                          <Input
                                            type="number"
                                            min="0"
                                            max={formData.embedded_order.discount_type === 'percentage' ? 100 : undefined}
                                            value={formData.embedded_order?.discount_value || ''}
                                            onChange={(e) => updateEmbeddedOrder('discount_value', parseFloat(e.target.value) || 0)}
                                            className="bg-white h-8 text-xs"
                                            placeholder={formData.embedded_order.discount_type === 'percentage' ? '0-100' : '0'}
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-[10px] text-slate-500">سبب الخصم</Label>
                                          <Input
                                            type="text"
                                            value={formData.embedded_order?.discount_reason || ''}
                                            onChange={(e) => updateEmbeddedOrder('discount_reason', e.target.value)}
                                            className="bg-white h-8 text-xs"
                                            placeholder="اختياري"
                                          />
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </>
                            )}

                            {/* Order Summary */}
                            <div className="p-3 bg-white rounded-lg shadow-sm border">
                              <div className="space-y-1 text-sm">
                                <div className="flex justify-between text-slate-600">
                                  <span>المجموع الفرعي:</span>
                                  <span>{(formData.embedded_order?.products || []).reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 0)), 0).toFixed(2)} ج.م</span>
                                </div>
                                {formData.visit_reason === 'place_order' && formData.embedded_order?.discount_type && formData.embedded_order?.discount_value > 0 && (
                                  <div className="flex justify-between text-red-500">
                                    <span>الخصم ({formData.embedded_order.discount_type === 'percentage' ? `${formData.embedded_order.discount_value}%` : 'ثابت'}):</span>
                                    <span>- {(() => {
                                      const subtotal = (formData.embedded_order?.products || []).reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 0)), 0);
                                      if (formData.embedded_order.discount_type === 'percentage') {
                                        return (subtotal * formData.embedded_order.discount_value / 100).toFixed(2);
                                      }
                                      return formData.embedded_order.discount_value.toFixed(2);
                                    })()} ج.م</span>
                                  </div>
                                )}
                                <div className="flex justify-between font-bold text-lg pt-2 border-t">
                                  <span>الإجمالي:</span>
                                  <span className={formData.visit_reason === 'product_demo' ? 'text-purple-600' : 'text-green-600'}>
                                    {formData.visit_reason === 'product_demo' ? 'مجاناً' : (() => {
                                      const subtotal = (formData.embedded_order?.products || []).reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 0)), 0);
                                      let discount = 0;
                                      if (formData.embedded_order?.discount_type && formData.embedded_order?.discount_value) {
                                        if (formData.embedded_order.discount_type === 'percentage') {
                                          discount = subtotal * formData.embedded_order.discount_value / 100;
                                        } else {
                                          discount = formData.embedded_order.discount_value;
                                        }
                                      }
                                      return `${Math.max(0, subtotal - discount).toFixed(2)} ج.م`;
                                    })()}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Order Notes */}
                            <div>
                              <Label className="text-xs font-medium text-slate-600">ملاحظات الطلب</Label>
                              <Textarea
                                value={formData.embedded_order?.order_notes || ''}
                                onChange={(e) => updateEmbeddedOrder('order_notes', e.target.value)}
                                className="bg-white h-16 text-sm resize-none"
                                placeholder="ملاحظات إضافية على الطلب..."
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}


                    {/* Follow Up & Rating */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Follow-up Date</Label>
                        <Input
                          type="datetime-local"
                          value={formData.follow_up_date}
                          onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Visit Rating</Label>
                        <div className="flex gap-1 mt-2">
                          {[1, 2, 3, 4, 5].map((rating) => (
                            <button
                              key={rating}
                              type="button"
                              onClick={() => setFormData({ ...formData, visit_rating: rating })}
                              className="focus:outline-none transition-transform hover:scale-110"
                            >
                              <Star
                                className={`h-6 w-6 ${formData.visit_rating >= rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'}`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Notes */}
                    <div>
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Key takeaways, doctor feedback, etc."
                        rows={3}
                      />
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-primary hover:bg-primary/90 rounded-full h-11"

                      disabled={loading || !formData.clinic_id || !formData.visit_reason}
                    >
                      {loading ? 'Processing...' : (editingVisit ? 'Update Visit Log' : 'Log Visit')}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Smart Filter Panel */}
        {showFilters && (
          <Card className="p-4 bg-gradient-to-r from-slate-50 to-white">
            <div className="flex flex-wrap gap-4 items-end">
              {/* Search */}
              <div className="flex-1 min-w-[200px]">
                <Label className="text-xs text-slate-500">{t('searchPlaceholder') || 'بحث'}</Label>
                <Input
                  type="text"
                  placeholder={t('searchPlaceholder') || 'بحث بالعيادة أو الملاحظات...'}
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  className="mt-1"
                />
              </div>

              {/* Date From */}
              <div className="w-36">
                <Label className="text-xs text-slate-500">من تاريخ</Label>
                <Input
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                  className="mt-1"
                />
              </div>

              {/* Date To */}
              <div className="w-36">
                <Label className="text-xs text-slate-500">إلى تاريخ</Label>
                <Input
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                  className="mt-1"
                />
              </div>

              {/* Clinic Filter */}
              <div className="w-48">
                <Label className="text-xs text-slate-500">{t('clinic') || 'العيادة'}</Label>
                <Select
                  value={filters.clinic_id || 'all'}
                  onValueChange={(v) => setFilters({ ...filters, clinic_id: v === 'all' ? '' : v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder={t('selectClinic') || 'كل العيادات'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل العيادات</SelectItem>
                    {clinics.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Reason Filter */}
              <div className="w-48">
                <Label className="text-xs text-slate-500">{t('visitReason') || 'السبب'}</Label>
                <Select
                  value={filters.visit_reason || 'all'}
                  onValueChange={(v) => setFilters({ ...filters, visit_reason: v === 'all' ? '' : v })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="كل الأسباب" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الأسباب</SelectItem>
                    <SelectItem value="successful">✅ ناجحة</SelectItem>
                    <SelectItem value="doctor_interested">🤔 الطبيب مهتم</SelectItem>
                    <SelectItem value="needs_follow_up">📞 تحتاج متابعة</SelectItem>
                    <SelectItem value="follow_up">🔄 متابعة</SelectItem>
                    <SelectItem value="product_demo">🎁 عرض منتج</SelectItem>
                    <SelectItem value="place_order">🛒 طلب</SelectItem>
                    <SelectItem value="issue">🔧 حل مشكلة</SelectItem>
                    <SelectItem value="opening_clinic">🏥 افتتاح</SelectItem>
                    <SelectItem value="responsible_absent">❌ غائب</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Clear Filters */}
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4 mr-1" />
                مسح الفلاتر
              </Button>
            </div>

            {/* Results Count */}
            <div className="mt-3 text-sm text-slate-500">
              عرض {filteredVisits.length} من أصل {visits.length} زيارة
            </div>
          </Card>
        )}

        {/* Content Area Rendering based on ViewMode */}
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
          {filteredVisits.length === 0 ? (
            <div className="col-span-full py-12 text-center bg-white rounded-xl border border-dashed border-slate-300">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <MapPin className="h-8 w-8 text-slate-300" />
              </div>
              <h3 className="text-lg font-medium text-slate-900">{filters.search || filters.clinic_id || filters.visit_reason ? 'لا توجد نتائج' : t('noVisitsRecorded')}</h3>
              <p className="text-slate-500">{filters.search || filters.clinic_id || filters.visit_reason ? 'جرب تغيير الفلاتر' : t('logFirstVisit')}</p>
            </div>
          ) : (
            filteredVisits.map(renderVisitCard)
          )}
        </div>
      </div>

      {/* Details Modal */}
      <Dialog open={!!selectedVisit} onOpenChange={(open) => !open && setSelectedVisit(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {t('visitDetails')}
              {selectedVisit?.is_verified && <CheckCircle className="h-5 w-5 text-green-500" />}
            </DialogTitle>
          </DialogHeader>

          {selectedVisit && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg border border-slate-100">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm">
                  <MapPin className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">
                    {clinics.find(c => c.id === selectedVisit.clinic_id)?.name || 'Unknown Clinic'}
                  </h3>
                  <p className="text-sm text-slate-500">{format(new Date(selectedVisit.visit_date), 'PPpp')}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-slate-500 uppercase">Reason</Label>
                  <p className="font-medium text-slate-800 mt-1">{selectedVisit.visit_reason?.replace('_', ' ')}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase">Result</Label>
                  <p className="font-medium text-slate-800 mt-1">{selectedVisit.visit_result?.replace('_', ' ')}</p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase">الحاضرون</Label>
                  <p className="font-medium text-slate-800 mt-1">
                    {Array.isArray(selectedVisit.attendees) && selectedVisit.attendees.length > 0
                      ? selectedVisit.attendees.map(a => a.name || a).join(', ')
                      : (typeof selectedVisit.attendees === 'string' ? selectedVisit.attendees : 'لم يتم تسجيل حاضرين')}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-slate-500 uppercase">Rating</Label>
                  <div className="flex mt-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < selectedVisit.visit_rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'}`} />
                    ))}
                  </div>
                </div>
              </div>

              {selectedVisit.samples_provided?.length > 0 && (
                <div>
                  <Label className="text-xs text-slate-500 uppercase mb-2 block">Samples Provided</Label>
                  <div className="space-y-2">
                    {selectedVisit.samples_provided.map((sample, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2 bg-slate-50 rounded border border-slate-100 text-sm">
                        <span>{sample.product_name}</span>
                        <span className="font-bold">x {sample.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedVisit.notes && (
                <div>
                  <Label className="text-xs text-slate-500 uppercase">Notes</Label>
                  <p className="text-sm text-slate-600 mt-1 bg-yellow-50/50 p-3 rounded-lg border border-yellow-100 leading-relaxed">
                    {selectedVisit.notes}
                  </p>
                </div>
              )}

              {/* Visit Chat Section */}
              <div className="border-t border-slate-100 pt-4">
                <Label className="text-xs text-slate-500 uppercase mb-2 flex items-center gap-2">
                  <span>💬</span> التعليقات ({selectedVisit.comments?.length || 0})
                </Label>

                {/* Comments List */}
                <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
                  {selectedVisit.comments?.length > 0 ? (
                    selectedVisit.comments.map((comment) => (
                      <div key={comment.id} className="flex gap-2 p-2 bg-slate-50 rounded-lg">
                        <div className="w-7 h-7 bg-primary/20 rounded-full flex items-center justify-center text-xs font-bold text-primary">
                          {comment.user_name?.charAt(0) || '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-700">{comment.user_name}</span>
                            <span className="text-xs text-slate-400">
                              {new Date(comment.created_at).toLocaleDateString('ar-EG')}
                            </span>
                          </div>
                          <p className="text-sm text-slate-600">{comment.content}</p>
                        </div>
                        {(user?.id === comment.user_id || user?.role === 'super_admin') && (
                          <button
                            onClick={async () => {
                              try {
                                await api.delete(`/visits/${selectedVisit.id}/comments/${comment.id}`);
                                toast.success('تم حذف التعليق');
                                // Refresh visit
                                const res = await api.get(`/visits/${selectedVisit.id}`);
                                setSelectedVisit(res.data);
                              } catch (e) {
                                toast.error('فشل في حذف التعليق');
                              }
                            }}
                            className="text-red-400 hover:text-red-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic text-center py-2">لا توجد تعليقات بعد</p>
                  )}
                </div>

                {/* Add Comment Input */}
                <div className="flex gap-2">
                  <Input
                    id="new-comment"
                    placeholder="اكتب تعليقاً..."
                    className="flex-1 text-sm"
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        try {
                          await api.post(`/visits/${selectedVisit.id}/comments`, { content: e.target.value.trim() });
                          e.target.value = '';
                          toast.success('تم إضافة التعليق');
                          // Refresh visit
                          const res = await api.get(`/visits/${selectedVisit.id}`);
                          setSelectedVisit(res.data);
                        } catch (err) {
                          toast.error('فشل في إضافة التعليق');
                        }
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    onClick={async () => {
                      const input = document.getElementById('new-comment');
                      if (input.value.trim()) {
                        try {
                          await api.post(`/visits/${selectedVisit.id}/comments`, { content: input.value.trim() });
                          input.value = '';
                          toast.success('تم إضافة التعليق');
                          // Refresh visit
                          const res = await api.get(`/visits/${selectedVisit.id}`);
                          setSelectedVisit(res.data);
                        } catch (err) {
                          toast.error('فشل في إضافة التعليق');
                        }
                      }
                    }}
                  >
                    إرسال
                  </Button>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100">

                {(user?.role === 'medical_rep' || user?.role === 'gm' || user?.role === 'super_admin') && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => {
                      handleEdit(selectedVisit);
                      setSelectedVisit(null);
                    }}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Visit
                  </Button>
                )}
                <Button
                  variant="ghost"
                  className="flex-1 text-slate-500"
                  onClick={() => setSelectedVisit(null)}
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Alert - kept separate to avoid nesting issues */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteVisitRecord')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('confirmDeleteVisit')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
};

export default Visits;