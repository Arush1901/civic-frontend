import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { reportsAPI, departmentsAPI } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Upload, MapPin, Building2 } from 'lucide-react';
import { loadModel, predictCategory } from '@/lib/tfjsModel';
import { useEffect } from 'react';

interface CreateReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: any[];
  onReportCreated: () => void;
}

const CATEGORIES = ['garbage', 'streetlight', 'road', 'water', 'electricity', 'other'];
const PRIORITIES = ['low', 'medium', 'high'];

const CreateReportDialog = ({
  open,
  onOpenChange,
  departments,
  onReportCreated,
}: CreateReportDialogProps) => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [autoCategory, setAutoCategory] = useState<string>('');
  const [availableDepartments, setAvailableDepartments] = useState<any[]>([]);
  const [autoAssignedDept, setAutoAssignedDept] = useState<string>('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    departmentId: '',
    priority: 'medium',
    location: '',
    latitude: 0,
    longitude: 0,
  });
    // 🔄 Auto-refresh nearest department when category or location changes
  useEffect(() => {
    if (formData.latitude && formData.longitude && (formData.category || autoCategory)) {
      departmentsAPI
        .getNearest({
          lat: formData.latitude,
          lon: formData.longitude,
          category: formData.category || autoCategory,
        })
        .then((deptRes) => {
          setAvailableDepartments([deptRes.data.department]);
          setAutoAssignedDept(deptRes.data.department.name);
        })
        .catch(() => {
          setAvailableDepartments([]);
          setAutoAssignedDept('');
        });
    }
  }, [formData.category, formData.latitude, formData.longitude]);


  // 🧠 Predict category automatically when an image is uploaded
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    await loadModel();
    const predicted = await predictCategory(file);

    if (predicted) {
      const labelMap: Record<string, string> = {
        garbage: 'garbage',
        road: 'road',
        light: 'streetlight',
        sewage: 'water',
      };
      const mapped = labelMap[predicted.toLowerCase()] || 'other';
      setAutoCategory(mapped);
      setFormData((prev) => ({ ...prev, category: mapped }));
      console.log('🧠 Predicted category:', predicted, '→ mapped to:', mapped);
    }
  };

  // 📍 Detect user location
  const handleUseMyLocation = async () => {
    if (!navigator.geolocation) {
      toast({
        title: 'Geolocation not supported',
        description: 'Your browser does not support location access.',
        variant: 'destructive',
      });
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`
          );
          const data = await response.json();
          const address = data.display_name || `Lat: ${latitude}, Lon: ${longitude}`;
          setFormData((prev) => ({
            ...prev,
            location: address,
            latitude,
            longitude,
          }));

          toast({
            title: 'Location detected',
            description: address,
          });

          // Fetch available nearby departments automatically
       const selectedCategory = formData.category || autoCategory;

if (selectedCategory) {
  const deptRes = await departmentsAPI.getNearest({
    lat: latitude,
    lon: longitude,
    category: selectedCategory,
  });
  setAvailableDepartments([deptRes.data.department]);
  setAutoAssignedDept(deptRes.data.department.name);
} else {
  console.log("⚠ Category not set yet — skipping nearest department fetch.");
}
        } catch {
          toast({
            title: 'Error fetching address',
            description: 'Unable to fetch location details.',
            variant: 'destructive',
          });
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setLocating(false);
        toast({
          title: 'Location access denied',
          description: err.message,
          variant: 'destructive',
        });
      }
    );
  };

  // 🚀 Submit report
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const formDataToSend = new FormData();
      formDataToSend.append('userId', user?.id || '');
      formDataToSend.append('title', formData.title);
      formDataToSend.append('description', formData.description);
      formDataToSend.append('category', formData.category || autoCategory);
      formDataToSend.append('priority', formData.priority);

      // ✅ Send coordinates
      if (formData.latitude && formData.longitude) {
        formDataToSend.append(
          'location',
          JSON.stringify({
            latitude: formData.latitude,
            longitude: formData.longitude,
          })
        );
      }

      if (imageFile) formDataToSend.append('image', imageFile);

      const response = await reportsAPI.create(formDataToSend);
      const assignedDept = response.data?.assignedDepartment || 'Nearest department';
      setAutoAssignedDept(assignedDept);

      toast({
        title: 'Report submitted',
        description: `Assigned to ${assignedDept}`,
      });

      onReportCreated();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to submit report',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submit New Report</DialogTitle>
          <DialogDescription>
            Report a civic issue in your area. Provide as much detail as possible.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              placeholder="Brief description of the issue"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Provide detailed information about the issue..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
            />
          </div>

          {/* Category + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.category || autoCategory}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="capitalize">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {autoCategory && (
                <p className="text-xs text-muted-foreground mt-1">
                  🧠 Detected automatically: <strong>{autoCategory}</strong>
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => setFormData({ ...formData, priority: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p} className="capitalize">
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label htmlFor="location">Location *</Label>
            <div className="flex gap-2">
              <Input
                id="location"
                placeholder="Street address or landmark"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="flex-1"
                required
              />
              <Button
                type="button"
                variant="secondary"
                onClick={handleUseMyLocation}
                disabled={locating}
              >
                <MapPin className="h-4 w-4 mr-1" />
                {locating ? 'Locating...' : 'Use My Location'}
              </Button>
            </div>
            {formData.latitude !== 0 && (
              <p className="text-xs text-muted-foreground">
                📍 Coordinates: {formData.latitude.toFixed(5)}, {formData.longitude.toFixed(5)}
              </p>
            )}
          </div>

          {/* Auto or Manual Department */}
          {availableDepartments.length > 0 && (
            <div className="space-y-2">
              <Label>Detected Department (you may override)</Label>
              <Select
                value={formData.departmentId || availableDepartments[0]._id}
                onValueChange={(value) => setFormData({ ...formData, departmentId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {availableDepartments.map((dept) => (
                    <SelectItem key={dept._id} value={dept._id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {autoAssignedDept && (
                <p className="text-xs text-muted-foreground mt-1">
                  🏛 Auto-selected: <strong>{autoAssignedDept}</strong>
                </p>
              )}
            </div>
          )}

          {/* Image Upload */}
          <div className="space-y-2">
            <Label htmlFor="image">Image (optional)</Label>
            <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
              <input
                type="file"
                id="image"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <label htmlFor="image" className="cursor-pointer">
                <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  {imageFile ? imageFile.name : 'Click to upload an image'}
                </p>
              </label>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} className="flex-1">
              {isLoading ? 'Submitting...' : 'Submit Report'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateReportDialog;

