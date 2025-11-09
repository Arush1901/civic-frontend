import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { headAPI, reportsAPI } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { LogOut, FileText, Clock, CheckCircle2 } from 'lucide-react';

const HeadDashboard = () => {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [reports, setReports] = useState<any[]>([]);
  const [departmentName, setDepartmentName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      const response = await headAPI.getDepartmentReports();
      setReports(response.data.reports || []);
      setDepartmentName(response.data.department || 'Department');
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusUpdate = async (reportId: string, newStatus: string) => {
    try {
      await headAPI.updateReportStatus(reportId, newStatus);
      toast({
        title: 'Status updated',
        description: 'Report status has been successfully updated.',
      });
      fetchReports();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update report status',
        variant: 'destructive',
      });
    }
  };

  const handleUploadCompletedImage = async (reportId: string, file: File) => {
    const formData = new FormData();
    formData.append('completedImage', file);

    try {
      await reportsAPI.uploadCompletedImage(reportId, formData);
      toast({
        title: 'Completed image uploaded',
        description: 'Report marked as resolved.',
      });
      fetchReports();
    } catch (err) {
      console.error('Error uploading completed image:', err);
      toast({
        title: 'Error',
        description: 'Failed to upload completed image.',
        variant: 'destructive',
      });
    }
  };

  const stats = {
    total: reports.length,
    resolved: reports.filter((r) => r.status === 'resolved').length,
    pending: reports.filter((r) => !['resolved', 'rejected'].includes(r.status)).length,
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border sticky top-0 z-10 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">{departmentName}</h1>
              <p className="text-sm text-muted-foreground">Manage reports for your department</p>
            </div>
            <Button variant="outline" onClick={logout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Total Reports</CardDescription>
              <CardTitle className="text-3xl">{stats.total}</CardTitle>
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
              <CardDescription>Resolved</CardDescription>
              <CardTitle className="text-3xl text-success">{stats.resolved}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 mr-1" />
                Issues fixed
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>Pending</CardDescription>
              <CardTitle className="text-3xl text-warning">{stats.pending}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-sm text-muted-foreground">
                <Clock className="h-4 w-4 mr-1" />
                In progress
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Department Reports</CardTitle>
            <CardDescription>Review and update report statuses</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <div className="h-12 w-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading reports...</p>
              </div>
            ) : reports.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No reports yet</h3>
                <p className="text-muted-foreground">Reports will appear here when submitted</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reports.map((report) => (
                  <div key={report._id} className="border border-border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">{report.title}</h3>
                        <p className="text-sm text-muted-foreground mb-2">{report.description}</p>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>By: {report.userId?.name || 'Unknown'}</span>
                          <span>•</span>
                          <span>{new Date(report.createdAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span className="capitalize">{report.priority} Priority</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Select
                        value={report.status}
                        onValueChange={(value) => handleStatusUpdate(report._id, value)}
                      >
                        <SelectTrigger className="w-[200px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="submitted">Submitted</SelectItem>
                          <SelectItem value="in_review">In Review</SelectItem>
                          <SelectItem value="assigned">Assigned</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* ✅ Upload Completed Image */}
                    {report.status !== 'resolved' && (
                      <div className="mt-3">
                        <label className="text-sm font-medium">Upload Completed Image:</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleUploadCompletedImage(report._id, file);
                          }}
                          className="mt-1 text-sm"
                        />
                      </div>
                    )}

                    {/* ✅ Show existing images */}
                    {report.imageUrl && (
                      <div className="mt-3">
                        <p className="text-xs text-muted-foreground">User Image:</p>
                        <img
                          src={report.imageUrl}
                          alt="Reported issue"
                          className="rounded-md border border-border max-h-48 object-cover mt-1"
                        />
                      </div>
                    )}

                    {report.completedImageUrl && (
                      <div className="mt-3">
                        <p className="text-xs text-green-600 font-medium">Completed Image:</p>
                        <img
                          src={report.completedImageUrl}
                          alt="Resolved issue"
                          className="rounded-md border border-green-400 max-h-48 object-cover mt-1"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default HeadDashboard;
