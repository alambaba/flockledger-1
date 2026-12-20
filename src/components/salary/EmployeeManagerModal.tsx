import React, { useState } from 'react';
import {
  AlertCircle,
  Pencil,
  Plus,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { useSalary } from '../../context/SalaryContext';
import { Employee } from '../../types/salary';
import { sanitizeDecimalInput } from '../../utils/numberInput';
import { formatNumber } from '../../utils/salaryCalculations';

interface EmployeeManagerModalProps {
  onClose: () => void;
}

export const EmployeeManagerModal: React.FC<EmployeeManagerModalProps> = ({ onClose }) => {
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useSalary();

  // Mode: list, create, edit
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [fixedPayText, setFixedPayText] = useState('10000'); // default 10000
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const startCreate = () => {
    setName('');
    setFixedPayText('10000');
    setDesignation('');
    setPhone('');
    setError(null);
    setEditingEmployee(null);
    setIsCreating(true);
  };

  const startEdit = (emp: Employee) => {
    setName(emp.name);
    setFixedPayText(String(emp.fixedPay || 10000));
    setDesignation(emp.designation || '');
    setPhone(emp.phone || '');
    setError(null);
    setIsCreating(false);
    setEditingEmployee(emp);
  };

  const cancelForm = () => {
    setIsCreating(false);
    setEditingEmployee(null);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Employee name is required.');
      return;
    }

    const parsedPay = parseFloat(fixedPayText);
    const fixedPay = isNaN(parsedPay) || parsedPay < 0 ? 10000 : parsedPay;

    if (isCreating) {
      addEmployee(name, fixedPay, designation, phone);
      cancelForm();
    } else if (editingEmployee) {
      updateEmployee(editingEmployee.id, {
        name,
        fixedPay,
        designation,
        phone,
      });
      cancelForm();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-[var(--card)] rounded-t-3xl sm:rounded-3xl border border-[var(--outline)] max-h-[92vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 bg-[var(--card)] border-b border-[var(--outline)] px-5 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-[var(--ink)]">
                Manage Employees
              </h3>
              <p className="text-xs text-[var(--muted)]">
                Add and configure employees & fixed base pay
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Create or Edit Form */}
          {(isCreating || editingEmployee) && (
            <form
              onSubmit={handleSubmit}
              className="p-4 rounded-2xl border border-indigo-500/40 bg-indigo-500/5 space-y-3.5"
            >
              <div className="flex items-center justify-between border-b border-indigo-500/20 pb-2">
                <h4 className="text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                  {isCreating ? 'Add New Employee' : `Edit: ${editingEmployee?.name}`}
                </h4>
                <button
                  type="button"
                  onClick={cancelForm}
                  className="text-xs font-semibold text-[var(--muted)] hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1 sm:col-span-1">
                  <label className="block text-xs font-semibold text-[var(--muted)]">
                    Employee Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError(null);
                    }}
                    placeholder="e.g. Ali Raza"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    autoFocus
                  />
                </div>

                <div className="space-y-1 sm:col-span-1">
                  <label className="block text-xs font-semibold text-[var(--muted)]">
                    Fixed Pay (Default: 10,000) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    dir="ltr"
                    maxLength={12}
                    required
                    value={fixedPayText}
                    onChange={(e) => {
                      setFixedPayText(sanitizeDecimalInput(e.target.value));
                      setError(null);
                    }}
                    placeholder="10000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-1">
                  <label className="block text-xs font-semibold text-[var(--muted)]">
                    Designation / Role
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Caretaker, Herder"
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1 sm:col-span-1">
                  <label className="block text-xs font-semibold text-[var(--muted)]">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0300-1234567"
                    className="w-full px-3.5 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-1.5 text-xs text-rose-600 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-bold cursor-pointer hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  {isCreating ? 'Save Employee' : 'Update Employee'}
                </button>
                <button
                  type="button"
                  onClick={cancelForm}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--outline)] bg-[var(--card)] text-xs font-semibold cursor-pointer hover:bg-[var(--surface)]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Action Row: Count + Add Button */}
          {!isCreating && !editingEmployee && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-[var(--muted)]">
                {employees.length} Active {employees.length === 1 ? 'Employee' : 'Employees'}
              </span>

              <button
                type="button"
                onClick={startCreate}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-bold cursor-pointer hover:bg-indigo-700 transition-colors shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Add Employee</span>
              </button>
            </div>
          )}

          {/* Employee Roster List */}
          <div className="space-y-2.5">
            {employees.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--muted)] rounded-2xl border border-[var(--outline)] bg-[var(--surface)]">
                No employees registered yet. Click &quot;Add Employee&quot; to add your first employee.
              </div>
            ) : (
              employees.map((emp) => (
                <div
                  key={emp.id}
                  className="p-3.5 rounded-2xl border border-[var(--outline)] bg-[var(--card)] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 font-bold">
                      <User className="w-5 h-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <h4 className="font-bold text-sm text-[var(--ink)] truncate">
                          {emp.name}
                        </h4>
                        {emp.designation && (
                          <span className="text-xs text-[var(--muted)] truncate">
                            • {emp.designation}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-xs text-[var(--muted)] mt-0.5">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          Fixed: Rs. {formatNumber(emp.fixedPay)}
                        </span>
                        {emp.phone && (
                          <span className="font-mono text-[11px]" dir="ltr">
                            {emp.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(emp)}
                      className="p-2 rounded-xl border border-[var(--outline)] bg-[var(--surface)] hover:bg-[var(--card-hi)] cursor-pointer text-indigo-600"
                      title="Edit employee"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Are you sure you want to remove employee "${emp.name}"? Past saved salary history will remain intact.`,
                          )
                        ) {
                          deleteEmployee(emp.id);
                        }
                      }}
                      className="p-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 cursor-pointer text-rose-600"
                      title="Delete employee"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
