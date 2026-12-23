import React, { useEffect, useState } from 'react';
import { FiTruck } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { addDaysISO, getTodayISO } from '../utils/dateUtils';
import Modal from './Modal';
import FileUploadControl from './FileUploadControl';

const TITLES = {
  bill: 'Quick Add Bill',
  document: 'Quick Add Document',
  vehicle: 'Quick Add Vehicle',
  reminder: 'Quick Add Reminder',
  task: 'Quick Add Task',
  expense: 'Quick Add Expense',
};

function QuickAddModal({ type, onClose }) {
  const {
    currentUser,
    family,
    addBill,
    addDocument,
    addVehicle,
    addCustomReminder,
    addTask,
    addExpense,
  } = useApp();

  const defaultOwner = family.members[0]?.name || currentUser?.fullName || 'Me';

  const [form, setForm] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (type === 'bill') {
      setForm({ name: '', category: 'Electricity', amount: '', dueDate: addDaysISO(5), status: 'Pending', receipt: null });
    } else if (type === 'document') {
      setForm({ title: '', category: 'Aadhaar Card', owner: defaultOwner, docNumber: '', expiryDate: '', file: null });
    } else if (type === 'vehicle') {
      setForm({ name: '', number: '', type: 'Car', insuranceExpiry: addDaysISO(30), pucExpiry: addDaysISO(30), nextServiceDate: addDaysISO(60), photo: null });
    } else if (type === 'reminder') {
      setForm({ title: '', category: 'Personal', date: addDaysISO(3), notes: '' });
    } else if (type === 'task') {
      setForm({ title: '', assignedTo: defaultOwner, priority: 'Medium', dueDate: getTodayISO() });
    } else if (type === 'expense') {
      setForm({ title: '', category: 'Food', amount: '', date: getTodayISO(), notes: '', receipt: null });
    }
  }, [type, defaultOwner]);

  if (!type) return null;

  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (type === 'bill') {
      if (!form.name?.trim() || !form.amount || Number(form.amount) <= 0 || !form.dueDate) {
        setError('Please enter bill name, valid amount, and due date.');
        return;
      }
      addBill({ ...form, name: form.name.trim() });
    } else if (type === 'document') {
      if (!form.title?.trim()) {
        setError('Please enter a document title.');
        return;
      }
      addDocument({
        ...form,
        title: form.title.trim(),
        file: form.file || null,
        fileName: form.file?.name || '',
        fileType: form.file?.type || '',
        fileData: form.file?.storage === 'local' ? form.file?.data || '' : '',
        fileUrl: form.file?.url || '',
        fileSize: form.file?.size || 0,
        fileUploadedAt: form.file?.uploadedAt || '',
      });
    } else if (type === 'vehicle') {
      if (!form.name?.trim() || !form.number?.trim()) {
        setError('Please enter vehicle name and number.');
        return;
      }
      addVehicle({ ...form, name: form.name.trim(), number: form.number.trim().toUpperCase(), lastServiceDate: '' });
    } else if (type === 'reminder') {
      if (!form.title?.trim() || !form.date) {
        setError('Please enter reminder title and date.');
        return;
      }
      addCustomReminder({ ...form, title: form.title.trim() });
    } else if (type === 'task') {
      if (!form.title?.trim() || !form.dueDate) {
        setError('Please enter task title and due date.');
        return;
      }
      addTask({ ...form, title: form.title.trim(), description: '', status: 'Pending' });
    } else if (type === 'expense') {
      if (!form.title?.trim() || !form.amount || Number(form.amount) <= 0 || !form.date) {
        setError('Please enter title, valid amount, and date.');
        return;
      }
      addExpense({ ...form, title: form.title.trim() });
    }

    onClose();
  };

  return (
    <Modal
      isOpen={Boolean(type)}
      onClose={onClose}
      title={TITLES[type] || 'Quick Add'}
      footer={
        <>
          <button type="button" className="btn btn-light-surface" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="quick-add-form" className="btn btn-primary">
            Save
          </button>
        </>
      }
    >
      <form id="quick-add-form" onSubmit={handleSubmit}>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        {type === 'bill' && (
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Bill Name *</label>
              <input className="form-control" value={form.name || ''} onChange={(e) => setField('name', e.target.value)} placeholder="e.g., Electricity Bill" />
            </div>
            <div className="col-6">
              <label className="form-label">Category</label>
              <select className="form-select" value={form.category || 'Electricity'} onChange={(e) => setField('category', e.target.value)}>
                {['Electricity', 'Water', 'Internet', 'House Rent', 'Mobile', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Amount *</label>
              <input type="number" min="1" step="0.01" className="form-control" value={form.amount || ''} onChange={(e) => setField('amount', e.target.value)} placeholder="0" />
            </div>
            <div className="col-6">
              <label className="form-label">Due Date *</label>
              <input type="date" className="form-control" value={form.dueDate || ''} onChange={(e) => setField('dueDate', e.target.value)} />
            </div>
            <div className="col-6">
              <label className="form-label">Status</label>
              <select className="form-select" value={form.status || 'Pending'} onChange={(e) => setField('status', e.target.value)}>
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div className="col-12">
              <FileUploadControl
                module="bills"
                allowPdf
                label="Upload Bill / Receipt (JPG, PNG, or PDF)"
                placeholderText="Attach a photo of your bill or PDF receipt"
                value={form.receipt || null}
                onChange={(receipt) => setField('receipt', receipt)}
                compact
              />
            </div>
          </div>
        )}

        {type === 'document' && (
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Document Title *</label>
              <input className="form-control" value={form.title || ''} onChange={(e) => setField('title', e.target.value)} placeholder="e.g., Passport - Ananya" />
            </div>
            <div className="col-6">
              <label className="form-label">Category</label>
              <select className="form-select" value={form.category || 'Aadhaar Card'} onChange={(e) => setField('category', e.target.value)}>
                {['Aadhaar Card', 'PAN Card', 'Driving Licence', 'Passport', 'Insurance', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Owner</label>
              <input className="form-control" value={form.owner || ''} onChange={(e) => setField('owner', e.target.value)} placeholder="Name" />
            </div>
            <div className="col-6">
              <label className="form-label">Document Number</label>
              <input className="form-control" value={form.docNumber || ''} onChange={(e) => setField('docNumber', e.target.value)} placeholder="Optional" />
            </div>
            <div className="col-6">
              <label className="form-label">Expiry Date</label>
              <input type="date" className="form-control" value={form.expiryDate || ''} onChange={(e) => setField('expiryDate', e.target.value)} />
            </div>
            <div className="col-12">
              <FileUploadControl
                module="documents"
                allowPdf
                label="Upload Document (JPG, PNG, or PDF)"
                placeholderText="Upload Aadhaar, PAN, Licence, Passport, or Insurance"
                value={form.file || null}
                onChange={(file) => setField('file', file)}
                maxDimension={1000}
                compact
              />
            </div>
          </div>
        )}

        {type === 'vehicle' && (
          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <label className="form-label">Vehicle Name *</label>
              <input className="form-control" value={form.name || ''} onChange={(e) => setField('name', e.target.value)} placeholder="e.g., Honda City" />
            </div>
            <div className="col-12 col-sm-6">
              <label className="form-label">Vehicle Number *</label>
              <input className="form-control" value={form.number || ''} onChange={(e) => setField('number', e.target.value)} placeholder="KA-05-AB-1234" />
            </div>
            <div className="col-6">
              <label className="form-label">Type</label>
              <select className="form-select" value={form.type || 'Car'} onChange={(e) => setField('type', e.target.value)}>
                {['Car', 'Bike', 'Scooter', 'EV', 'Other'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Insurance Expiry</label>
              <input type="date" className="form-control" value={form.insuranceExpiry || ''} onChange={(e) => setField('insuranceExpiry', e.target.value)} />
            </div>
            <div className="col-6">
              <label className="form-label">PUC Expiry</label>
              <input type="date" className="form-control" value={form.pucExpiry || ''} onChange={(e) => setField('pucExpiry', e.target.value)} />
            </div>
            <div className="col-6">
              <label className="form-label">Next Service</label>
              <input type="date" className="form-control" value={form.nextServiceDate || ''} onChange={(e) => setField('nextServiceDate', e.target.value)} />
            </div>
            <div className="col-12">
              <FileUploadControl
                module="vehicles"
                allowPdf={false}
                placeholderIcon={FiTruck}
                label="Upload Vehicle Photo (JPG or PNG)"
                placeholderText="Add a photo of your vehicle"
                value={form.photo || null}
                onChange={(photo) => setField('photo', photo)}
                compact
              />
            </div>
          </div>
        )}

        {type === 'reminder' && (
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Reminder Title *</label>
              <input className="form-control" value={form.title || ''} onChange={(e) => setField('title', e.target.value)} placeholder="e.g., Renew gym membership" />
            </div>
            <div className="col-6">
              <label className="form-label">Category</label>
              <select className="form-select" value={form.category || 'Personal'} onChange={(e) => setField('category', e.target.value)}>
                {['Personal', 'Family', 'Finance', 'Home', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Reminder Date *</label>
              <input type="date" className="form-control" value={form.date || ''} onChange={(e) => setField('date', e.target.value)} />
            </div>
            <div className="col-12">
              <label className="form-label">Notes</label>
              <textarea rows="2" className="form-control" value={form.notes || ''} onChange={(e) => setField('notes', e.target.value)} placeholder="Optional details" />
            </div>
          </div>
        )}

        {type === 'task' && (
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Task Title *</label>
              <input className="form-control" value={form.title || ''} onChange={(e) => setField('title', e.target.value)} placeholder="e.g., Buy groceries" />
            </div>
            <div className="col-6">
              <label className="form-label">Assign To</label>
              {family.members.length > 0 ? (
                <select className="form-select" value={form.assignedTo || defaultOwner} onChange={(e) => setField('assignedTo', e.target.value)}>
                  {family.members.map((m) => (
                    <option key={m.id} value={m.name}>{m.name}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  className="form-control"
                  value={form.assignedTo || ''}
                  onChange={(e) => setField('assignedTo', e.target.value)}
                  placeholder="Your name"
                />
              )}
            </div>
            <div className="col-6">
              <label className="form-label">Priority</label>
              <select className="form-select" value={form.priority || 'Medium'} onChange={(e) => setField('priority', e.target.value)}>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label">Due Date *</label>
              <input type="date" className="form-control" value={form.dueDate || ''} onChange={(e) => setField('dueDate', e.target.value)} />
            </div>
          </div>
        )}

        {type === 'expense' && (
          <div className="row g-3">
            <div className="col-12">
              <label className="form-label">Expense Title *</label>
              <input className="form-control" value={form.title || ''} onChange={(e) => setField('title', e.target.value)} placeholder="e.g., Grocery shopping" />
            </div>
            <div className="col-6">
              <label className="form-label">Category</label>
              <select className="form-select" value={form.category || 'Food'} onChange={(e) => setField('category', e.target.value)}>
                {['Food', 'Shopping', 'Electricity', 'Transport', 'Medical', 'Education', 'Other'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="col-6">
              <label className="form-label">Amount *</label>
              <input type="number" min="1" step="0.01" className="form-control" value={form.amount || ''} onChange={(e) => setField('amount', e.target.value)} placeholder="0" />
            </div>
            <div className="col-12">
              <label className="form-label">Date *</label>
              <input type="date" className="form-control" value={form.date || ''} onChange={(e) => setField('date', e.target.value)} />
            </div>
            <div className="col-12">
              <FileUploadControl
                module="expenses"
                allowPdf
                label="Upload Payment Receipt / Bill (JPG, PNG, or PDF)"
                placeholderText="Attach a receipt photo or PDF"
                value={form.receipt || null}
                onChange={(receipt) => setField('receipt', receipt)}
                compact
              />
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
}

export default QuickAddModal;
