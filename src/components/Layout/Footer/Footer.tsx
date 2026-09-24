import { FiGithub, FiTwitter, FiLinkedin, FiHeart } from 'react-icons/fi';
import './Footer.css';

const Footer = () => {
    const year = new Date().getFullYear();

    return (
        <footer className="footer">
            <div className="footer-left">
                <span>© {year} SRS Portal. All rights reserved.</span>
            </div>

            <div className="footer-center">
                <a href="#">Privacy Policy</a>
                <a href="#">Terms of Service</a>
                <a href="#">Support</a>
                <a href="#">Documentation</a>
            </div>

            <div className="footer-right">
                <span className="made-with">
                    Made with <FiHeart className="heart-icon" /> v1.0.0
                </span>
                <div className="social-icons">
                    <a href="#"><FiGithub /></a>
                    <a href="#"><FiTwitter /></a>
                    <a href="#"><FiLinkedin /></a>
                </div>
            </div>
        </footer>
    );
};

export default Footer;