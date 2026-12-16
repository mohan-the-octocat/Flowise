import PropTypes from 'prop-types'
import { motion } from 'framer-motion'
import useReducedMotion from '@/hooks/useReducedMotion'

// ==============================|| ANIMATION FOR CONTENT ||============================== //

const NavMotion = ({ children }) => {
    const prefersReducedMotion = useReducedMotion()

    const motionVariants = prefersReducedMotion
        ? {
              initial: { opacity: 1, scale: 1 },
              in: { opacity: 1, scale: 1 },
              out: { opacity: 1, scale: 1 }
          }
        : {
              initial: {
                  opacity: 0,
                  scale: 0.99
              },
              in: {
                  opacity: 1,
                  scale: 1
              },
              out: {
                  opacity: 0,
                  scale: 1.01
              }
          }

    const motionTransition = prefersReducedMotion
        ? { duration: 0 }
        : {
              type: 'tween',
              ease: 'anticipate',
              duration: 0.4
          }

    return (
        <motion.div initial='initial' animate='in' exit='out' variants={motionVariants} transition={motionTransition}>
            {children}
        </motion.div>
    )
}

NavMotion.propTypes = {
    children: PropTypes.node
}

export default NavMotion
