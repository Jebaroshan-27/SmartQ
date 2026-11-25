import React, { useState, useEffect } from 'react';
import {
  Layers,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Edit2,
  Trash2,
  Tag,
  FolderPlus,
} from 'lucide-react';
import categoryService from '../../services/category.service';
import organizationService from '../../services/organization.service';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';

const ServiceCategories = () => {
  const [categories, setCategories] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'Active',
    icon: 'Layers',
  });
  const [toastMessage, setToastMessage] = useState('');

  const loadData = () => {
    setCategories(categoryService.getAll());
    setOrganizations(organizationService.getAll());
  };

  useEffect(() => {
    loadData();

    const handleStorageChange = () => {
      loadData();
    };

    window.addEventListener('smartq_storage_change', handleStorageChange);
    return () => {
      window.removeEventListener('smartq_storage_change', handleStorageChange);
    };
  }, []);

  const openCreateModal = () => {
    setFormData({
      name: '',
      description: '',
      status: 'Active',
      icon: 'Layers',
    });
    setIsEditing(false);
    setCurrentId(null);
    setIsModalOpen(true);
  };

  const openEditModal = (cat) => {
    setFormData({
      name: cat.name || '',
      description: cat.description || '',
      status: cat.status || 'Active',
      icon: cat.icon || 'Layers',
    });
    setIsEditing(true);
    setCurrentId(cat.id);
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      if (isEditing && currentId) {
        categoryService.update(currentId, formData);
        setToastMessage('Category updated successfully.');
      } else {
        categoryService.create(formData);
        setToastMessage('Category created successfully.');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = (id) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      categoryService.delete(id);
      setToastMessage('Category deleted.');
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const totalCategories = categories.length;
  const activeCategories = categories.filter((c) => c.status === 'Active' || !c.status).length;
  const inactiveCategories = totalCategories - activeCategories;

  const filteredCategories = categories.filter((cat) => {
    const matchesSearch =
      cat.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.description?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && (cat.status === 'Active' || !cat.status)) ||
      (statusFilter === 'inactive' && cat.status === 'Inactive');

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 tracking-tight">
            Service Categories
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Global service classification catalog for citizen exploration and organization onboarding.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover shadow-sm transition cursor-pointer shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-emerald-800 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage('')}
            className="text-emerald-600 hover:text-emerald-900 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* 1. Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Total Categories
            </span>
            <span className="text-2xl font-bold text-gray-900 mt-1 block">
              {totalCategories}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Active Categories
            </span>
            <span className="text-2xl font-bold text-emerald-600 mt-1 block">
              {activeCategories}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">
              Inactive
            </span>
            <span className="text-2xl font-bold text-gray-500 mt-1 block">
              {inactiveCategories}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-gray-50 text-gray-500 flex items-center justify-center border border-gray-200">
            <Tag className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Filter & Search */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80 lg:w-96">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search categories by name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-4 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary w-full md:w-auto"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* 3. Category Grid */}
      {filteredCategories.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm">
          <EmptyState
            icon={Layers}
            title="No Categories Found"
            message={
              categories.length === 0
                ? 'No service categories have been configured yet.'
                : 'No categories match your search criteria.'
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCategories.map((cat) => {
            const orgCount = organizations.filter(
              (o) => o.category?.toLowerCase() === cat.name?.toLowerCase()
            ).length;

            return (
              <div
                key={cat.id}
                className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between hover:border-primary/40 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center font-bold">
                      <Layers className="w-5 h-5" />
                    </div>
                    <StatusBadge status={cat.status || 'Active'} />
                  </div>

                  <h3 className="text-base font-semibold text-gray-900 mt-3">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                    {cat.description || 'General queue and service category.'}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <span className="text-xs text-gray-500 font-medium">
                    {orgCount} {orgCount === 1 ? 'organization' : 'organizations'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditModal(cat)}
                      className="w-9 h-9 text-gray-500 hover:text-gray-900 hover:bg-gray-100 border border-gray-200 rounded-lg flex items-center justify-center transition cursor-pointer"
                      title="Edit Category"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(cat.id)}
                      className="w-9 h-9 text-rose-500 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg flex items-center justify-center transition cursor-pointer"
                      title="Delete Category"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditing ? 'Edit Service Category' : 'Create Service Category'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Healthcare, Banking, Citizen Services"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Description
            </label>
            <textarea
              rows="3"
              placeholder="Explain the queue and business types classified under this category..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            ></textarea>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">
              Status
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full text-sm px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent bg-white"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="h-10 px-4 text-sm text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-hover shadow-sm transition cursor-pointer"
            >
              {isEditing ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ServiceCategories;
