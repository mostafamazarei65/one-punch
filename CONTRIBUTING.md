# Contributing to Load Test Orchestrator

Thank you for your interest in contributing to the Load Test Orchestrator! This document provides guidelines and instructions for contributing.

## How to Contribute

### Reporting Bugs

If you find a bug, please create an issue with:
- Clear description of the bug
- Steps to reproduce
- Expected vs actual behavior
- Environment details (OS, Go version, k6 version)
- Relevant logs or error messages

### Suggesting Features

Feature requests are welcome! Please include:
- Clear description of the feature
- Use case and motivation
- Possible implementation approach
- Any relevant examples

### Code Contributions

1. **Fork the repository**
2. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. **Make your changes**
4. **Write or update tests**
5. **Ensure code quality**
   ```bash
   go fmt ./...
   go vet ./...
   go test ./...
   ```
6. **Commit with clear messages**
   ```bash
   git commit -m "Add feature: description"
   ```
7. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```
8. **Create a Pull Request**

## Development Setup

See [INSTALL.md](INSTALL.md) for complete setup instructions.

Quick start:
```bash
make setup
make run
```

## Code Style

- Follow standard Go conventions
- Use `gofmt` for formatting
- Write clear, self-documenting code
- Add comments for complex logic
- Keep functions focused and small

## Testing

- Write unit tests for new functions
- Update integration tests when needed
- Ensure all tests pass before submitting PR
- Aim for good test coverage

```bash
# Run tests
make test

# Run with coverage
go test -cover ./...
```

## Documentation

- Update README.md for user-facing changes
- Update API.md for API changes
- Add JSDoc comments for React components
- Update INSTALL.md for setup changes

## Pull Request Process

1. Update documentation
2. Add tests for new functionality
3. Ensure CI passes
4. Request review from maintainers
5. Address review feedback
6. Squash commits if requested

## Code Review

All submissions require review. We use GitHub pull requests for this purpose.

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

## Questions?

Feel free to open an issue for any questions or concerns.

