import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  CalculatedEmployeeMonthlySalary,
  Employee,
  MonthlySalaryRecord,
  MonthlySalarySummary,
  OverallFundSummary,
  OwnerFundEntry,
} from '../types/salary';
import {
  calculateEmployeeMonthlySalary,
  calculateMonthlySummary,
  calculateOverallFundSummary,
  getCurrentMonthKey,
  getPreviousMonthKey,
} from '../utils/salaryCalculations';

const STORAGE_KEYS = {
  EMPLOYEES: 'salary_app_employees_v1',
  SALARY_RECORDS: 'salary_app_records_v1',
  OWNER_FUNDS: 'salary_app_owner_funds_v1',
  SELECTED_MONTH: 'salary_app_selected_month_v1',
};

interface SalaryContextType {
  employees: Employee[];
  salaryRecords: MonthlySalaryRecord[];
  ownerFunds: OwnerFundEntry[];
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  // Employee management
  addEmployee: (name: string, fixedPay?: number, designation?: string, phone?: string) => Employee;
  updateEmployee: (id: string, updates: { name?: string; fixedPay?: number; designation?: string; phone?: string }) => void;
  deleteEmployee: (id: string) => void;
  // Salary processing
  saveMonthlySalary: (
    month: string,
    employeeId: string,
    data: { bonus: number; advanceThisMonth: number; recovery: number; notes?: string },
  ) => void;
  resetMonthlySalary: (month: string, employeeId: string) => void;
  // Owner funds
  addOwnerFund: (amount: number, note: string, date?: string) => void;
  updateOwnerFund: (id: string, amount: number, note: string, date: string) => void;
  deleteOwnerFund: (id: string) => void;
  // Computed values
  currentMonthCalculations: CalculatedEmployeeMonthlySalary[];
  monthlySummary: MonthlySalarySummary;
  overallFundSummary: OverallFundSummary;
  resetAllData: () => void;
}

const SalaryContext = createContext<SalaryContextType | undefined>(undefined);

function getInitialData() {
  const currentMonth = getCurrentMonthKey();
  const prevMonth = getPreviousMonthKey(currentMonth);

  // Check employees
  const rawEmployees = localStorage.getItem(STORAGE_KEYS.EMPLOYEES);
  let employees: Employee[] = [];
  if (rawEmployees) {
    try {
      employees = JSON.parse(rawEmployees);
    } catch {
      employees = [];
    }
  }

  // Check salary records
  const rawRecords = localStorage.getItem(STORAGE_KEYS.SALARY_RECORDS);
  let salaryRecords: MonthlySalaryRecord[] = [];
  if (rawRecords) {
    try {
      salaryRecords = JSON.parse(rawRecords);
    } catch {
      salaryRecords = [];
    }
  }

  // Check owner funds
  const rawFunds = localStorage.getItem(STORAGE_KEYS.OWNER_FUNDS);
  let ownerFunds: OwnerFundEntry[] = [];
  if (rawFunds) {
    try {
      ownerFunds = JSON.parse(rawFunds);
    } catch {
      ownerFunds = [];
    }
  }

  // If no employees stored, populate seed data
  if (employees.length === 0) {
    const emp1: Employee = {
      id: 'emp_1',
      name: 'Ali Raza',
      fixedPay: 10000,
      designation: 'Field Caretaker',
      createdAt: Date.now() - 60 * 86400000,
    };
    const emp2: Employee = {
      id: 'emp_2',
      name: 'Muhammad Usman',
      fixedPay: 10000,
      designation: 'Herder',
      createdAt: Date.now() - 45 * 86400000,
    };
    const emp3: Employee = {
      id: 'emp_3',
      name: 'Tariq Mehmood',
      fixedPay: 12000,
      designation: 'Assistant Manager',
      createdAt: Date.now() - 30 * 86400000,
    };
    employees = [emp1, emp2, emp3];

    // Seed previous month record to demonstrate opening advance calculation
    salaryRecords = [
      {
        id: `${prevMonth}_emp_1`,
        month: prevMonth,
        employeeId: 'emp_1',
        fixedPaySnapshot: 10000,
        bonus: 500,
        advanceThisMonth: 4000,
        recovery: 1000,
        isProcessed: true,
        notes: 'Advance for medical expenses',
        savedAt: Date.now() - 25 * 86400000,
      },
      {
        id: `${prevMonth}_emp_2`,
        month: prevMonth,
        employeeId: 'emp_2',
        fixedPaySnapshot: 10000,
        bonus: 0,
        advanceThisMonth: 2000,
        recovery: 500,
        isProcessed: true,
        notes: 'Monthly advance',
        savedAt: Date.now() - 25 * 86400000,
      },
    ];

    // Seed owner funds
    const todayStr = new Date().toISOString().slice(0, 10);
    ownerFunds = [
      {
        id: 'fund_1',
        amount: 60000,
        note: 'Opening Farm Capital Injection',
        date: todayStr,
        createdAt: Date.now() - 35 * 86400000,
      },
    ];

    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
    localStorage.setItem(STORAGE_KEYS.SALARY_RECORDS, JSON.stringify(salaryRecords));
    localStorage.setItem(STORAGE_KEYS.OWNER_FUNDS, JSON.stringify(ownerFunds));
  }

  const storedMonth = localStorage.getItem(STORAGE_KEYS.SELECTED_MONTH);
  const selectedMonth = storedMonth && storedMonth.includes('-') ? storedMonth : currentMonth;

  return { employees, salaryRecords, ownerFunds, selectedMonth };
}

export const SalaryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => getInitialData(), []);

  const [employees, setEmployees] = useState<Employee[]>(initial.employees);
  const [salaryRecords, setSalaryRecords] = useState<MonthlySalaryRecord[]>(initial.salaryRecords);
  const [ownerFunds, setOwnerFunds] = useState<OwnerFundEntry[]>(initial.ownerFunds);
  const [selectedMonth, setSelectedMonthState] = useState<string>(initial.selectedMonth);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EMPLOYEES, JSON.stringify(employees));
  }, [employees]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SALARY_RECORDS, JSON.stringify(salaryRecords));
  }, [salaryRecords]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.OWNER_FUNDS, JSON.stringify(ownerFunds));
  }, [ownerFunds]);

  const setSelectedMonth = (month: string) => {
    setSelectedMonthState(month);
    localStorage.setItem(STORAGE_KEYS.SELECTED_MONTH, month);
  };

  // Add Employee
  const addEmployee = (
    name: string,
    fixedPay: number = 10000,
    designation?: string,
    phone?: string,
  ): Employee => {
    const newEmp: Employee = {
      id: `emp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      fixedPay: typeof fixedPay === 'number' && fixedPay >= 0 ? fixedPay : 10000,
      designation: designation?.trim() || undefined,
      phone: phone?.trim() || undefined,
      createdAt: Date.now(),
    };
    setEmployees((prev) => [...prev, newEmp]);
    return newEmp;
  };

  // Update Employee
  const updateEmployee = (
    id: string,
    updates: { name?: string; fixedPay?: number; designation?: string; phone?: string },
  ) => {
    setEmployees((prev) =>
      prev.map((emp) => {
        if (emp.id !== id) return emp;
        return {
          ...emp,
          name: updates.name !== undefined ? updates.name.trim() : emp.name,
          fixedPay:
            typeof updates.fixedPay === 'number' && updates.fixedPay >= 0
              ? updates.fixedPay
              : emp.fixedPay,
          designation:
            updates.designation !== undefined ? updates.designation.trim() : emp.designation,
          phone: updates.phone !== undefined ? updates.phone.trim() : emp.phone,
        };
      }),
    );
  };

  // Delete Employee
  const deleteEmployee = (id: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  // Save Monthly Salary Record (counts as processed for that month)
  const saveMonthlySalary = (
    month: string,
    employeeId: string,
    data: { bonus: number; advanceThisMonth: number; recovery: number; notes?: string },
  ) => {
    const emp = employees.find((e) => e.id === employeeId);
    if (!emp) return;

    const recordId = `${month}_${employeeId}`;
    const newRecord: MonthlySalaryRecord = {
      id: recordId,
      month,
      employeeId,
      fixedPaySnapshot: emp.fixedPay,
      bonus: Math.max(0, Number(data.bonus) || 0),
      advanceThisMonth: Math.max(0, Number(data.advanceThisMonth) || 0),
      recovery: Math.max(0, Number(data.recovery) || 0),
      isProcessed: true,
      notes: data.notes?.trim() || undefined,
      savedAt: Date.now(),
    };

    setSalaryRecords((prev) => {
      const idx = prev.findIndex((r) => r.id === recordId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = newRecord;
        return copy;
      }
      return [...prev, newRecord];
    });
  };

  // Reset or unmark a monthly salary
  const resetMonthlySalary = (month: string, employeeId: string) => {
    const recordId = `${month}_${employeeId}`;
    setSalaryRecords((prev) => prev.filter((r) => r.id !== recordId));
  };

  // Owner Funds actions
  const addOwnerFund = (amount: number, note: string, date?: string) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const newFund: OwnerFundEntry = {
      id: `fund_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      amount: Math.max(0, Number(amount) || 0),
      note: note.trim() || 'Owner Capital',
      date: date || todayStr,
      createdAt: Date.now(),
    };
    setOwnerFunds((prev) => [newFund, ...prev]);
  };

  const updateOwnerFund = (id: string, amount: number, note: string, date: string) => {
    setOwnerFunds((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        return {
          ...f,
          amount: Math.max(0, Number(amount) || 0),
          note: note.trim() || f.note,
          date: date || f.date,
        };
      }),
    );
  };

  const deleteOwnerFund = (id: string) => {
    setOwnerFunds((prev) => prev.filter((f) => f.id !== id));
  };

  // Reset all data to fresh state
  const resetAllData = () => {
    localStorage.removeItem(STORAGE_KEYS.EMPLOYEES);
    localStorage.removeItem(STORAGE_KEYS.SALARY_RECORDS);
    localStorage.removeItem(STORAGE_KEYS.OWNER_FUNDS);
    localStorage.removeItem(STORAGE_KEYS.SELECTED_MONTH);
    const fresh = getInitialData();
    setEmployees(fresh.employees);
    setSalaryRecords(fresh.salaryRecords);
    setOwnerFunds(fresh.ownerFunds);
    setSelectedMonthState(fresh.selectedMonth);
  };

  // Computed calculations for selected month
  const currentMonthCalculations = useMemo(() => {
    return employees.map((emp) =>
      calculateEmployeeMonthlySalary(emp, selectedMonth, salaryRecords),
    );
  }, [employees, selectedMonth, salaryRecords]);

  // Monthly summary
  const monthlySummary = useMemo(() => {
    return calculateMonthlySummary(currentMonthCalculations, selectedMonth);
  }, [currentMonthCalculations, selectedMonth]);

  // Overall fund summary
  const overallFundSummary = useMemo(() => {
    return calculateOverallFundSummary(ownerFunds, salaryRecords);
  }, [ownerFunds, salaryRecords]);

  return (
    <SalaryContext.Provider
      value={{
        employees,
        salaryRecords,
        ownerFunds,
        selectedMonth,
        setSelectedMonth,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        saveMonthlySalary,
        resetMonthlySalary,
        addOwnerFund,
        updateOwnerFund,
        deleteOwnerFund,
        currentMonthCalculations,
        monthlySummary,
        overallFundSummary,
        resetAllData,
      }}
    >
      {children}
    </SalaryContext.Provider>
  );
};

export function useSalary(): SalaryContextType {
  const context = useContext(SalaryContext);
  if (!context) {
    throw new Error('useSalary must be used within a SalaryProvider');
  }
  return context;
}
