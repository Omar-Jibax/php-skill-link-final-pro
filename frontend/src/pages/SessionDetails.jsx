import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
    ArrowLeft,
    Calendar,
    Clock,
    MapPin,
    Video,
    User,
    CheckCircle2,
    XCircle,
    PlayCircle,
    AlertCircle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import BottomNav from '@/components/layout/BottomNav'
import { getSessionById } from '@/services/sessionService'
import { showError } from '@/lib/toast'

const SessionDetails = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const [session, setSession] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        loadSession()
    }, [id])

    const loadSession = async () => {
        setLoading(true)
        try {
            const data = await getSessionById(id)
            setSession(data)
        } catch (error) {
            console.error('Error loading session:', error)
            showError('Failed to load session details')
        } finally {
            setLoading(false)
        }
    }

    const getStatusBadge = (status) => {
        if (!status) return null

        const badges = {
            scheduled: { bg: 'bg-blue-100 dark:bg-blue-900/20', text: 'text-blue-700 dark:text-blue-300', icon: Calendar },
            in_progress: { bg: 'bg-green-100 dark:bg-green-900/20', text: 'text-green-700 dark:text-green-300', icon: PlayCircle },
            completed: { bg: 'bg-purple-100 dark:bg-purple-900/20', text: 'text-purple-700 dark:text-purple-300', icon: CheckCircle2 },
            cancelled: { bg: 'bg-red-100 dark:bg-red-900/20', text: 'text-red-700 dark:text-red-300', icon: XCircle },
        }
        const badge = badges[status] || badges.scheduled
        const Icon = badge.icon

        return (
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${badge.bg} ${badge.text}`}>
                <Icon className="w-4 h-4" />
                {status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </span>
        )
    }

    const getPlatformIcon = (platform) => {
        return <Video className="w-5 h-5" />
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    if (!session) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-4">
                <AlertCircle className="w-16 h-16 text-slate-400 mb-4" />
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Session Not Found</h2>
                <p className="text-slate-600 dark:text-slate-400 mb-6">The session you are looking for does not exist or has been removed.</p>
                <Button onClick={() => navigate('/sessions')}>Back to Sessions</Button>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20 md:pb-0 transition-colors duration-300">
            <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-30">
                <div className="container mx-auto px-4 py-4 flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => navigate(-1)}
                        className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white">Session Details</h1>
                </div>
            </header>

            <main className="container mx-auto px-4 py-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    <Card className="max-w-3xl mx-auto bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm">
                        <CardHeader className="border-b border-slate-100 dark:border-slate-700/50 pb-6">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">{session.title}</h2>
                                    <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400">
                                        <div className="flex items-center gap-1.5">
                                            <Calendar className="w-4 h-4" />
                                            <span>{new Date(session.start_time).toLocaleDateString('en-US', {
                                                weekday: 'long',
                                                month: 'long',
                                                day: 'numeric',
                                                year: 'numeric'
                                            })}</span>
                                        </div>
                                    </div>
                                </div>
                                {getStatusBadge(session.status)}
                            </div>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-8">
                            {/* Time and Duration */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50">
                                    <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Time</h3>
                                    <div className="flex items-center gap-3 text-slate-900 dark:text-white">
                                        <Clock className="w-5 h-5 text-blue-500" />
                                        <div>
                                            <p className="font-medium">
                                                {new Date(session.start_time).toLocaleTimeString('en-US', {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })} - {new Date(session.end_time).toLocaleTimeString('en-US', {
                                                    hour: '2-digit',
                                                    minute: '2-digit'
                                                })}
                                            </p>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                Duration: {Math.round((new Date(session.end_time) - new Date(session.start_time)) / (1000 * 60))} minutes
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50">
                                    <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Location</h3>
                                    <div className="flex items-center gap-3 text-slate-900 dark:text-white">
                                        {session.meeting_link ? getPlatformIcon(session.meeting_platform) : <MapPin className="w-5 h-5 text-emerald-500" />}
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium capitalize">
                                                {session.meeting_platform?.replace('-', ' ') || session.location || 'Zoom'}
                                            </p>
                                            {session.meeting_link && (
                                                <a
                                                    href={session.meeting_link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-sm text-blue-600 dark:text-blue-400 hover:underline truncate block"
                                                >
                                                    Join Meeting
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Description */}
                            {session.description && (
                                <div>
                                    <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Description</h3>
                                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                                        {session.description}
                                    </p>
                                </div>
                            )}

                            {/* Participants */}
                            <div>
                                <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">Participants</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Mentee */}
                                    {session.mentee && (
                                        <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 transition-colors">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                                                {session.mentee.profile_photo_url ? (
                                                    <img src={session.mentee.profile_photo_url} alt={session.mentee.full_name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <User className="w-5 h-5 text-slate-400" />
                                                )}
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-900 dark:text-white">{session.mentee.full_name}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">Mentee</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Mentor */}
                                    {session.mentor && (
                                        <div className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 transition-colors">
                                            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                                                {session.mentor.profile_photo_url ? (
                                                    <img src={session.mentor.profile_photo_url} alt={session.mentor.full_name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <User className="w-5 h-5 text-slate-400" />
                                                )}
                                            </div>
                                            <div>
                                                <p className="font-medium text-slate-900 dark:text-white">{session.mentor.full_name}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">Mentor</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </main>

            <BottomNav />
        </div>
    )
}

export default SessionDetails
