import { Link } from 'react-router-dom'
import { ArrowRight, LockKeyhole, Sparkles } from 'lucide-react'
import { authenticate } from '../api'
import { Brand, HeroArt, Notice } from '../ui'
import { useFormAction } from '../shared'

export function Access({ register, onAuth, connectionError }) {
  const auth = useFormAction(onAuth)
  const demo = import.meta.env.VITE_DEMO_ACCOUNTS === 'true'
  return <main className="access-shell">
    <section className="access-story">
      <Brand />
      <div className="access-intro">
        <span className="hero-kicker"><Sparkles size={14} /> COLLEGE OF INFORMATION TECHNOLOGY</span>
        <h1>A space for<br /> ideas to grow.</h1>
        <p>Connect with your academic community, develop projects, and bring good ideas to life.</p>
      </div>
      <HeroArt />
      <p className="access-caption">CIT PROJECTHUB <span>•</span> ACADEMIC WORKSPACE</p>
    </section>
    <section className="access-form">
      <div className="access-form-inner">
        <span className="access-icon"><LockKeyhole size={23} /></span>
        <h2>{register ? 'Create a student account' : 'Welcome to ProjectHub'}</h2>
        <p>{register ? 'Register with your student details to request access.' : 'Sign in to continue to your workspace.'}</p>
        {(auth.error || connectionError) && <Notice error>{auth.error || connectionError}</Notice>}
        <form className="form-stack" onSubmit={event => {
          event.preventDefault()
          const fields = new FormData(event.currentTarget)
          auth.run(() => authenticate(register ? 'register' : 'login', register ? fields : Object.fromEntries(fields)))
        }}>
          {register && <label>Full name<input name="name" autoComplete="name" placeholder="Your full name" required maxLength={120} /></label>}
          <label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@example.edu" required maxLength={255} /></label>
          {register && <label>Student number<input name="student_number" placeholder="CIT-1234" required maxLength={40} /></label>}
          <label>Password<input type="password" name="password" autoComplete={register ? 'new-password' : 'current-password'} placeholder="Enter your password" minLength={register ? 8 : undefined} required maxLength={255} /></label>
          {register && <>
            <label>Confirm password<input type="password" name="password_confirmation" autoComplete="new-password" required minLength={8} maxLength={255} /></label>
            <label>Student ID image<input type="file" name="student_id" accept=".jpg,.jpeg,.png,.webp" required /><small>JPG, PNG, or WebP. Up to 5 MB.</small></label>
          </>}
          <button className="button primary" disabled={auth.busy}>{auth.busy ? 'Please wait…' : register ? 'Request access' : 'Sign in'} <ArrowRight size={17} /></button>
        </form>
        <p className="access-switch">{register ? 'Already have an account?' : 'New to ProjectHub?'} <Link to={register ? '/sign-in' : '/register'}>{register ? 'Sign in' : 'Register as a student'}</Link></p>
        {demo && !register && <div className="demo-panel"><strong>Explore the workspace</strong><div>{['Admin', 'Teacher', 'Student'].map(role => <button key={role} type="button" className="button secondary small" disabled={auth.busy} onClick={() => auth.run(() => authenticate('login', { email: role.toLowerCase() + '@projecthub.test', password: 'ProjectHubDemo!' }))}>{role} demo</button>)}</div></div>}
      </div>
    </section>
  </main>
}
