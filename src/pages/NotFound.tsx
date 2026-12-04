import { Btn, Page } from '../ui/kit'

export default function NotFound() {
  return (
    <Page className="nf" label="Page not found">
      <div className="nf-window" aria-hidden="true"><span /></div>
      <p className="kicker">404 · this window is dark</p>
      <h1>Nobody is home here.</h1>
      <p className="lede">The room you were looking for isn’t in the building. Try the concourse; every hall starts there.</p>
      <div className="hero-cta"><Btn to="/concourse">Go to the Concourse</Btn><Btn to="/" kind="ghost">Back to the building</Btn></div>
    </Page>
  )
}
