import PropTypes from 'prop-types'

const SkipNavLink = ({ targetId = 'main-content', label = 'Skip to main content' }) => {
    const handleClick = () => {
        const target = document.getElementById(targetId)
        if (target) {
            target.focus()
        }
    }

    return (
        <a href={`#${targetId}`} className='skip-nav-link' onClick={handleClick}>
            {label}
        </a>
    )
}

SkipNavLink.propTypes = {
    targetId: PropTypes.string,
    label: PropTypes.string
}

export default SkipNavLink
