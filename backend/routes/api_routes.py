from flask import Blueprint, jsonify, request

bp = Blueprint('api', __name__, url_prefix='/api')

@bp.route('/status', methods=['GET'])
def status():
    """Get API status"""
    return jsonify({'api': 'running', 'version': '1.0.0'}), 200

@bp.route('/info', methods=['GET'])
def info():
    """Get API information"""
    return jsonify({
        'name': 'Adaptive Clarity System API',
        'version': '1.0.0',
        'description': 'Backend API for Adaptive Clarity System'
    }), 200
