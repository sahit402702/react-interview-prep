import React from 'react';
import DataTable, { Column } from './DataTable';

// ============================================================================
// EXAMPLE DATA TYPES
// ============================================================================

interface User {
  id: number;
  name: string;
  email: string;
  age: number;
  department: string;
  salary: number;
  status: 'active' | 'inactive';
  joinDate: Date;
}

// ============================================================================
// EXAMPLE APP
// ============================================================================

function App() {
  // Sample data
  const users: User[] = [
    {
      id: 1,
      name: 'John Doe',
      email: 'john.doe@example.com',
      age: 32,
      department: 'Engineering',
      salary: 85000,
      status: 'active',
      joinDate: new Date('2020-03-15'),
    },
    {
      id: 2,
      name: 'Jane Smith',
      email: 'jane.smith@example.com',
      age: 28,
      department: 'Marketing',
      salary: 72000,
      status: 'active',
      joinDate: new Date('2021-07-01'),
    },
    {
      id: 3,
      name: 'Bob Johnson',
      email: 'bob.johnson@example.com',
      age: 45,
      department: 'Sales',
      salary: 95000,
      status: 'inactive',
      joinDate: new Date('2018-01-10'),
    },
    {
      id: 4,
      name: 'Alice Williams',
      email: 'alice.williams@example.com',
      age: 35,
      department: 'Engineering',
      salary: 105000,
      status: 'active',
      joinDate: new Date('2019-09-20'),
    },
    {
      id: 5,
      name: 'Charlie Brown',
      email: 'charlie.brown@example.com',
      age: 29,
      department: 'Design',
      salary: 78000,
      status: 'active',
      joinDate: new Date('2022-02-14'),
    },
    {
      id: 6,
      name: 'Diana Prince',
      email: 'diana.prince@example.com',
      age: 31,
      department: 'HR',
      salary: 68000,
      status: 'active',
      joinDate: new Date('2020-11-05'),
    },
    {
      id: 7,
      name: 'Ethan Hunt',
      email: 'ethan.hunt@example.com',
      age: 38,
      department: 'Operations',
      salary: 88000,
      status: 'inactive',
      joinDate: new Date('2017-06-12'),
    },
    {
      id: 8,
      name: 'Fiona Green',
      email: 'fiona.green@example.com',
      age: 26,
      department: 'Marketing',
      salary: 65000,
      status: 'active',
      joinDate: new Date('2023-01-08'),
    },
    {
      id: 9,
      name: 'George Miller',
      email: 'george.miller@example.com',
      age: 42,
      department: 'Engineering',
      salary: 120000,
      status: 'active',
      joinDate: new Date('2016-04-22'),
    },
    {
      id: 10,
      name: 'Hannah Lee',
      email: 'hannah.lee@example.com',
      age: 30,
      department: 'Finance',
      salary: 92000,
      status: 'active',
      joinDate: new Date('2021-03-18'),
    },
  ];

  // Column configuration with custom renders
  const columns: Column<User>[] = [
    {
      key: 'id',
      title: 'ID',
      sortable: true,
    },
    {
      key: 'name',
      title: 'Name',
      sortable: true,
    },
    {
      key: 'email',
      title: 'Email',
      sortable: true,
    },
    {
      key: 'age',
      title: 'Age',
      sortable: true,
    },
    {
      key: 'department',
      title: 'Department',
      sortable: true,
    },
    {
      key: 'salary',
      title: 'Salary',
      sortable: true,
      render: (value) => `$${value.toLocaleString()}`,
    },
    {
      key: 'status',
      title: 'Status',
      sortable: true,
      render: (value) => (
        <span
          style={{
            padding: '0.25rem 0.75rem',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 600,
            backgroundColor: value === 'active' ? '#d1fae5' : '#fee2e2',
            color: value === 'active' ? '#065f46' : '#991b1b',
          }}
        >
          {value.toUpperCase()}
        </span>
      ),
    },
    {
      key: 'joinDate',
      title: 'Join Date',
      sortable: true,
      render: (value: Date) => value.toLocaleDateString(),
    },
  ];

  // Row click handler
  const handleRowClick = (user: User) => {
    alert(`Clicked on ${user.name} (${user.email})`);
  };

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '2rem', color: '#111827' }}>
        Employee Directory
      </h1>
      
      <DataTable
        data={users}
        columns={columns}
        pageSize={5}
        onRowClick={handleRowClick}
      />
    </div>
  );
}

export default App;
