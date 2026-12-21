import '../styles.css'
import '../app/preferences'

document.getElementById('failed')!.hidden = !new URLSearchParams(location.search).has('failed')
