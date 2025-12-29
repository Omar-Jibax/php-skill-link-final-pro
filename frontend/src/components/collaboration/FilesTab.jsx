import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Upload, 
  FileText, 
  Image as ImageIcon, 
  File, 
  Link as LinkIcon, 
  Github,
  ExternalLink,
  Download,
  Trash2,
  Plus
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { showSuccess, showError } from '@/lib/toast'
import { api } from '@/lib/api'

const FilesTab = ({ projectId, project, isOwner, isMember }) => {
  const [files, setFiles] = useState([])
  const [links, setLinks] = useState([])
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [showLinkDialog, setShowLinkDialog] = useState(false)
  const [newLink, setNewLink] = useState({ url: '', title: '', type: 'github' })
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    loadFiles()
    loadLinks()
  }, [projectId])

  const loadFiles = async () => {
    try {
      // TODO: Implement API endpoint for project files
      const response = await api.get(`/projects/${projectId}/files`)
      setFiles(response.data || [])
    } catch (error) {
      // Silently handle 404/501 errors (feature not implemented yet)
      if (error.message?.includes('Route not found') || error.message?.includes('not yet implemented')) {
        setFiles([])
        return
      }
      console.error('Error loading files:', error)
      setFiles([])
    }
  }

  const loadLinks = async () => {
    try {
      // TODO: Implement API endpoint for project links
      // For now, we'll check if project has links field
      if (project?.links && Array.isArray(project.links)) {
        setLinks(project.links)
      }
    } catch (error) {
      console.error('Error loading links:', error)
      setLinks([])
    }
  }

  const handleFileUpload = async (event) => {
    const file = event.target.files[0]
    if (!file) return

    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('project_id', projectId)

    try {
      const response = await api.post(`/projects/${projectId}/files`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      showSuccess('File uploaded successfully')
      setShowUploadDialog(false)
      loadFiles()
    } catch (error) {
      console.error('Error uploading file:', error)
      showError('Failed to upload file')
    } finally {
      setUploading(false)
    }
  }

  const handleAddLink = async () => {
    if (!newLink.url.trim()) {
      showError('URL is required')
      return
    }

    try {
      // TODO: Implement API endpoint for adding links
      const response = await api.post(`/projects/${projectId}/links`, newLink)
      showSuccess('Link added successfully')
      setShowLinkDialog(false)
      setNewLink({ url: '', title: '', type: 'github' })
      loadLinks()
    } catch (error) {
      console.error('Error adding link:', error)
      showError('Failed to add link')
    }
  }

  const handleDeleteFile = async (fileId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return

    try {
      await api.delete(`/projects/${projectId}/files/${fileId}`)
      showSuccess('File deleted successfully')
      loadFiles()
    } catch (error) {
      console.error('Error deleting file:', error)
      showError('Failed to delete file')
    }
  }

  const handleDeleteLink = async (linkId) => {
    if (!window.confirm('Are you sure you want to delete this link?')) return

    try {
      await api.delete(`/projects/${projectId}/links/${linkId}`)
      showSuccess('Link deleted successfully')
      loadLinks()
    } catch (error) {
      console.error('Error deleting link:', error)
      showError('Failed to delete link')
    }
  }

  const getFileIcon = (fileName) => {
    const ext = fileName.split('.').pop()?.toLowerCase()
    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(ext)) {
      return <ImageIcon className="w-5 h-5 text-blue-500" />
    }
    if (['pdf'].includes(ext)) {
      return <FileText className="w-5 h-5 text-red-500" />
    }
    return <File className="w-5 h-5 text-gray-500" />
  }

  const formatFileSize = (bytes) => {
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Files & Resources</h2>
        {/* Upload/Add buttons - Only for owners */}
        {isOwner && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowLinkDialog(true)}
              className="border-blue-200 dark:border-blue-500/30"
            >
              <LinkIcon className="w-4 h-4 mr-2" />
              Add Link
            </Button>
            <Button
              onClick={() => setShowUploadDialog(true)}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload File
            </Button>
          </div>
        )}
      </div>

      {/* GitHub Links Section */}
      {links.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Github className="w-5 h-5" />
            Repository Links
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {links.map((link, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Github className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                          <h4 className="font-semibold text-gray-900 dark:text-white truncate">
                            {link.title || 'Repository'}
                          </h4>
                        </div>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 dark:text-blue-400 hover:underline truncate block"
                        >
                          {link.url}
                        </a>
                      </div>
                      {/* Delete link - Only for owners */}
                      {isOwner && (
                        <button
                          onClick={() => handleDeleteLink(link.id || idx)}
                          className="text-red-500 hover:text-red-700 dark:hover:text-red-400 ml-2"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Files Section */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Uploaded Files ({files.length})
        </h3>
        {files.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {files.map((file) => (
              <motion.div
                key={file.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      {getFileIcon(file.name || file.file_name)}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-gray-900 dark:text-white truncate mb-1">
                          {file.name || file.file_name}
                        </h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {formatFileSize(file.size || file.file_size)}
                        </p>
                        {file.uploaded_at && (
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                            {new Date(file.uploaded_at).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <a
                          href={file.url || file.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-500 hover:text-blue-700 dark:hover:text-blue-400"
                          title="Download"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        {/* Delete file - Only for owners */}
                        {isOwner && (
                          <button
                            onClick={() => handleDeleteFile(file.id)}
                            className="text-red-500 hover:text-red-700 dark:hover:text-red-400"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                No files uploaded yet
              </p>
              {/* Upload button - Only for owners */}
              {isOwner && (
                <Button
                  onClick={() => setShowUploadDialog(true)}
                  variant="outline"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Your First File
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload File</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <input
              type="file"
              onChange={handleFileUpload}
              disabled={uploading}
              className="w-full"
            />
            {uploading && (
              <p className="text-sm text-gray-500">Uploading...</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUploadDialog(false)}>
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Link Dialog */}
      <Dialog open={showLinkDialog} onOpenChange={setShowLinkDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Repository Link</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Input
              placeholder="Link title (e.g., Frontend Repository)"
              value={newLink.title}
              onChange={(e) => setNewLink({ ...newLink, title: e.target.value })}
            />
            <Input
              placeholder="https://github.com/username/repo"
              value={newLink.url}
              onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
            />
            <select
              value={newLink.type}
              onChange={(e) => setNewLink({ ...newLink, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 dark:border-border rounded-lg bg-white dark:bg-background"
            >
              <option value="github">GitHub</option>
              <option value="gitlab">GitLab</option>
              <option value="bitbucket">Bitbucket</option>
              <option value="other">Other</option>
            </select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLinkDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddLink}>
              Add Link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default FilesTab

