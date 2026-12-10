pipeline {
  agent any

  environment {
    DOCKERHUB_USER = 'nishanthpodugu'
    S3_BUCKET = 'todo-devops-nishanth-2026'
    AWS_DEFAULT_REGION = 'ap-south-1'
    // Confirm this is the Web Server EC2 private IPv4 address.
    WEB_IP = '172.31.44.220'
  }

  triggers {
    githubPush()
  }

  options {
    timestamps()
    disableConcurrentBuilds()
  }

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Backend Test') {
      steps {
        dir('backend') {
          sh 'npm install --no-audit --no-fund'
          sh 'npm test'
        }
      }
    }

    stage('Frontend Build Test') {
      steps {
        dir('frontend') {
          sh 'npm install --no-audit --no-fund'
          sh 'npm run build'
        }
      }
    }

    stage('Archive Frontend Build to S3') {
      steps {
        sh '''
          set -eu
          mkdir -p artifacts
          tar -czf artifacts/frontend-build-${BUILD_NUMBER}.tar.gz -C frontend dist
          aws s3 cp artifacts/frontend-build-${BUILD_NUMBER}.tar.gz \\
            s3://${S3_BUCKET}/builds/frontend-build-${BUILD_NUMBER}.tar.gz \\
            --region ${AWS_DEFAULT_REGION}
        '''
      }
    }

    stage('Build Docker Images') {
      steps {
        sh '''
          set -eu
          docker build -t ${DOCKERHUB_USER}/todo-backend:${BUILD_NUMBER} \\
                       -t ${DOCKERHUB_USER}/todo-backend:latest ./backend
          docker build -t ${DOCKERHUB_USER}/todo-frontend:${BUILD_NUMBER} \\
                       -t ${DOCKERHUB_USER}/todo-frontend:latest ./frontend
        '''
      }
    }

    stage('Push Docker Images') {
      steps {
        withCredentials([usernamePassword(
          credentialsId: 'dockerhub-creds',
          usernameVariable: 'DOCKER_USER',
          passwordVariable: 'DOCKER_TOKEN'
        )]) {
          sh '''
            set +x
            echo "$DOCKER_TOKEN" | docker login -u "$DOCKER_USER" --password-stdin
            docker push ${DOCKERHUB_USER}/todo-backend:${BUILD_NUMBER}
            docker push ${DOCKERHUB_USER}/todo-backend:latest
            docker push ${DOCKERHUB_USER}/todo-frontend:${BUILD_NUMBER}
            docker push ${DOCKERHUB_USER}/todo-frontend:latest
            docker logout
          '''
        }
      }
    }

    stage('Deploy to Web Server') {
      steps {
        sshagent(credentials: ['ec2-ssh']) {
          sh '''
            set -eu
            ssh -o StrictHostKeyChecking=no ubuntu@${WEB_IP} \\
              "mkdir -p ~/todo-app"

            scp -o StrictHostKeyChecking=no docker-compose.yml \\
              ubuntu@${WEB_IP}:~/todo-app/docker-compose.yml

            ssh -o StrictHostKeyChecking=no ubuntu@${WEB_IP} \\
              "cd ~/todo-app && test -f .env && test -f global-bundle.pem && docker compose config -q && docker compose pull && docker compose up -d --remove-orphans"
          '''
        }
      }
    }
  }

  post {
    success {
      echo 'Build, tests, image publishing, S3 archive and deployment completed.'
    }
    failure {
      echo 'Pipeline failed. Review the stage and Jenkins Console Output.'
    }
    always {
      sh 'docker logout || true'
    }
  }
}
