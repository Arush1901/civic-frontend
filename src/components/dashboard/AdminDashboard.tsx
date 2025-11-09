import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { adminAPI, departmentsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogOut, Users, FileText, Building2, TrendingUp } from 'lucide-react';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [overview, setOverview] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [users, setUsers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedDept, setSelectedDept] = useState('');

  useEffect(() => {
    fetchData();
    loadUsersAndDepartments();
  }, []);

  const fetchData = async () => {
    try {
      const [overviewRes, analyticsRes] = await Promise.all([
        adminAPI.getOverview(),
        adminAPI.getAnalytics(),
      ]);
      setOverview(overviewRes.data);
      setAnalytics(analyticsRes.data);
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadUsersAndDepartments = async () => {
    try {
      const [usersRes, deptsRes] = await Promise.all([
        adminAPI.getUsers(),
        departmentsAPI.getAll(),
      ]);
      setUsers(usersRes.data);
      setDepartments(deptsRes.data);
    } catch (error) {
      console.error('Error loading users/departments:', error);
    }
  };

  const handleAssignHead = async () => {
    if (!selectedUser || !selectedDept) return alert('Please select both user and department.');
    try {
      await adminAPI.assignDepartmentHead(selectedUser, selectedDept);
      alert('User assigned as department head successfully.');
      setSelectedUser('');
      setSelectedDept('');
    } catch (error) {
      console.error('Error assigning department head:', error);
      alert('Failed to assign department head.');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border sticky top-0 z-10 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">System overview and management</p>
            </div>
            <Button variant="outline" onClick={logout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Users</CardDescription>
              <CardTitle className="text-3xl">{overview?.totalUsers || 0}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-muted-foreground">
                <Users className="h-4 w-4 mr-1" />
                Registered citizens
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Reports</CardDescription>
              <CardTitle className="text-3xl">{overview?.totalReports || 0}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-muted-foreground">
                <FileText className="h-4 w-4 mr-1" />
                All submissions
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Departments</CardDescription>
              <CardTitle className="text-3xl">{overview?.totalDepartments || 0}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-muted-foreground">
                <Building2 className="h-4 w-4 mr-1" />
                Active departments
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Resolution Rate</CardDescription>
              <CardTitle className="text-3xl text-success">{overview?.resolutionRate || '0%'}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-muted-foreground">
                <TrendingUp className="h-4 w-4 mr-1" />
                Resolved reports
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Reports by Status</CardTitle>
              <CardDescription>Current distribution of report statuses</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics?.reportsByStatus?.map((item: any) => (
                  <div key={item._id} className="flex items-center justify-between">
                    <span className="text-sm capitalize">{item._id.replace('_', ' ')}</span>
                    <span className="font-semibold">{item.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

<Card className="max-h-72 overflow-y-auto">
  <CardHeader>
    <CardTitle>% Completed by Department</CardTitle>
    <CardDescription>Resolution rate across departments</CardDescription>
  </CardHeader>
  <CardContent>
    {analytics?.completionByDepartment?.length ? (
      <div className="space-y-3">
        {analytics.completionByDepartment.map((item: any, index: number) => (
          <div
            key={index}
            className="flex items-center justify-between border-b border-border pb-1"
          >
            <span className="text-sm capitalize truncate w-1/2">
              {item.department || "Unnamed Department"}
            </span>
            <span className="font-semibold text-sm">
              {item.completionRate.toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    ) : (
      <p className="text-sm text-muted-foreground">No data available</p>
    )}
  </CardContent>
</Card>

        </div>

        {/* Assign Department Head Section */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Assign Department Head</CardTitle>
            <CardDescription>Choose a user and assign them to a department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <select
                id="userSelect"
                className="border border-input rounded-md p-2 w-full md:w-1/3"
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
              >
                <option value="">Select User</option>
                {users?.map((u: any) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>

              <select
                id="departmentSelect"
                className="border border-input rounded-md p-2 w-full md:w-1/3"
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
              >
                <option value="">Select Department</option>
                {departments?.map((d: any) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>

              <Button
                variant="default"
                onClick={handleAssignHead}
                disabled={!selectedUser || !selectedDept}
              >
                Assign Head
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default AdminDashboard;
